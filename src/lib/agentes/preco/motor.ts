/**
 * Motor de preço da Yield (regra do Pedro), em função pura.
 *
 *   Longe da data (>= dias_longe): 10 a 20% acima da mediana do comp set.
 *     Quanto mais o mercado já vendeu, mais perto dos 20%.
 *   Perto da data: olha a ocupação do mercado naquela noite.
 *     Mercado cheio  → segura ou sobe (nunca baixa a tarifa atual).
 *     Mercado vazio  → desconto progressivo até a data, parando no piso.
 *     No meio        → prêmio mínimo sobre a mediana.
 *   Sempre: piso e teto do imóvel são respeitados, noites já vendidas não
 *   mudam, e cada linha leva um motivo de uma frase para o cockpit.
 */
import { diferencaEmDias, intervaloDeDatas } from "@/lib/dominio/datas";
import { percentil, type MercadoDoDia } from "./mercado";

export interface RegraPreco {
  piso: number;
  teto: number;
  tarifaBase?: number | null;
  premioMin: number; // 0.10 = 10%
  premioMax: number; // 0.20 = 20%
  diasLonge: number; // a partir de quantos dias a data é "longe"
  descontoMax: number; // desconto máximo perto da data, antes do piso
  minimoNoites: number;
  minimoNoitesPerto: number;
}

export const REGRA_PADRAO: Omit<RegraPreco, "piso" | "teto"> = {
  premioMin: 0.1,
  premioMax: 0.2,
  diasLonge: 30,
  descontoMax: 0.35,
  minimoNoites: 2,
  minimoNoitesPerto: 1,
};

export const LIMIAR_CHEIO = 0.75;
export const LIMIAR_VAZIO = 0.5;
/** Abaixo disso a ocupação do comp set não é confiável para dar desconto. */
export const AMOSTRA_MINIMA = 5;
/** Janela em que a estadia mínima cai para preencher buracos. */
export const DIAS_ESTADIA_CURTA = 7;
/** Variação mínima para valer uma linha no cockpit. */
export const VARIACAO_MINIMA = 0.02;

export interface TarifaVigente {
  tarifa: number;
  minimoNoites: number;
}

export interface EntradaMotor {
  hoje: string;
  horizonteDias?: number; // padrão 90
  regra: RegraPreco;
  mercado: Map<string, MercadoDoDia>;
  tarifasAtuais: Map<string, TarifaVigente>;
  /** Noites já vendidas do imóvel (não mexe). */
  noitesVendidas: Set<string>;
  /** Tarifa usada quando não há tarifa vigente registrada (ex.: imoveis.diaria). */
  tarifaPadrao?: number | null;
}

export interface LinhaProposta {
  data: string;
  diasAteData: number;
  atual: number | null;
  proposto: number;
  minimoAtual: number | null;
  minimo: number;
  referencia: number;
  ocupacaoMercado: number;
  percentil: number | null;
  motivo: string;
}

const reais = (v: number) => `R$ ${Math.round(v).toLocaleString("pt-BR")}`;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const limitar = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function validarRegra(r: RegraPreco): string[] {
  const erros: string[] = [];
  if (!(r.piso > 0)) erros.push("piso precisa ser maior que zero");
  if (r.teto < r.piso) erros.push("teto precisa ser maior ou igual ao piso");
  if (r.premioMin < 0 || r.premioMax < r.premioMin) erros.push("prêmios inválidos");
  if (r.descontoMax < 0 || r.descontoMax >= 1) erros.push("desconto máximo precisa estar entre 0 e 1");
  if (r.diasLonge < 1) erros.push("dias_longe precisa ser pelo menos 1");
  if (r.minimoNoites < 1 || r.minimoNoitesPerto < 1) erros.push("estadia mínima precisa ser pelo menos 1");
  return erros;
}

/** Proposta para uma noite. Devolve null quando não há o que propor. */
export function proporNoite(
  data: string,
  e: Omit<EntradaMotor, "horizonteDias">,
): LinhaProposta | null {
  const { regra, hoje } = e;
  const dias = diferencaEmDias(hoje, data);
  if (dias < 0 || e.noitesVendidas.has(data)) return null;

  const m = e.mercado.get(data);
  const vigente = e.tarifasAtuais.get(data) ?? null;
  const atual = vigente?.tarifa ?? e.tarifaPadrao ?? null;
  const referencia = m?.medianaDisponiveis ?? m?.medianaGeral ?? regra.tarifaBase ?? null;
  if (referencia == null) return null;

  const ocupacao = m?.ocupacao ?? 0;
  const amostraOk = (m?.amostra ?? 0) >= AMOSTRA_MINIMA;
  const longe = dias >= regra.diasLonge;
  let bruto: number;
  let motivo: string;
  let vazioPerto = false;

  if (!amostraOk) {
    bruto = referencia * (1 + regra.premioMin);
    motivo = `Comp set com poucos dados nesta noite (${m?.amostra ?? 0} anúncios): ${pct(regra.premioMin)} acima da referência de ${reais(referencia)}, sem desconto.`;
  } else if (longe) {
    const forca = limitar((ocupacao - 0.3) / 0.4, 0, 1);
    const premio = regra.premioMin + (regra.premioMax - regra.premioMin) * forca;
    bruto = referencia * (1 + premio);
    motivo = `Faltam ${dias} dias e o mercado está ${pct(ocupacao)} vendido: ${pct(premio)} acima da mediana do comp set (${reais(referencia)}).`;
  } else if (ocupacao >= LIMIAR_CHEIO) {
    const alvo = referencia * (1 + regra.premioMax);
    bruto = Math.max(atual ?? 0, alvo);
    motivo =
      atual != null && atual >= alvo
        ? `Mercado ${pct(ocupacao)} ocupado a ${dias} dias: segura a tarifa atual.`
        : `Mercado ${pct(ocupacao)} ocupado a ${dias} dias: sobe para ${pct(regra.premioMax)} acima da mediana (${reais(referencia)}).`;
  } else if (ocupacao <= LIMIAR_VAZIO) {
    vazioPerto = true;
    const urgencia = limitar((regra.diasLonge - dias) / regra.diasLonge, 0, 1);
    const desconto = regra.descontoMax * urgencia;
    bruto = referencia * (1 + regra.premioMin) * (1 - desconto);
    motivo = `Mercado só ${pct(ocupacao)} ocupado a ${dias} dias: desconto de ${pct(desconto)} para vender a noite.`;
  } else {
    bruto = referencia * (1 + regra.premioMin);
    motivo = `Mercado ${pct(ocupacao)} ocupado a ${dias} dias: ${pct(regra.premioMin)} acima da mediana (${reais(referencia)}).`;
  }

  let proposto = Math.round(limitar(bruto, regra.piso, regra.teto));
  if (bruto < regra.piso) motivo += ` Parou no piso de ${reais(regra.piso)}.`;
  else if (bruto > regra.teto) motivo += ` Limitado ao teto de ${reais(regra.teto)}.`;
  // Arredondamento nunca pode furar o piso.
  if (proposto < regra.piso) proposto = Math.ceil(regra.piso);

  const minimo = vazioPerto && dias <= DIAS_ESTADIA_CURTA ? regra.minimoNoitesPerto : regra.minimoNoites;

  return {
    data,
    diasAteData: dias,
    atual,
    proposto,
    minimoAtual: vigente?.minimoNoites ?? null,
    minimo,
    referencia: Math.round(referencia),
    ocupacaoMercado: Math.round(ocupacao * 10000) / 10000,
    percentil: m ? percentil(proposto, m.precosDisponiveis) : null,
    motivo,
  };
}

/** Vale levar ao cockpit? Mudança de preço relevante ou de estadia mínima. */
export function mudaAlgo(l: LinhaProposta): boolean {
  if (l.atual == null) return true;
  if (l.minimoAtual != null && l.minimoAtual !== l.minimo) return true;
  return Math.abs(l.proposto - l.atual) / l.atual >= VARIACAO_MINIMA;
}

/** Propostas para as próximas `horizonteDias` noites (padrão 90). */
export function proporTarifas(e: EntradaMotor): LinhaProposta[] {
  const erros = validarRegra(e.regra);
  if (erros.length) throw new Error(`Regra de preço inválida: ${erros.join("; ")}`);
  return intervaloDeDatas(e.hoje, e.horizonteDias ?? 90)
    .map((d) => proporNoite(d, e))
    .filter((l): l is LinhaProposta => l != null && mudaAlgo(l));
}

/** Resumo de uma frase para o card do lote no cockpit. */
export function resumirLote(linhas: LinhaProposta[]): string {
  if (linhas.length === 0) return "Nenhuma mudança proposta.";
  const sobe = linhas.filter((l) => l.atual != null && l.proposto > l.atual).length;
  const desce = linhas.filter((l) => l.atual != null && l.proposto < l.atual).length;
  const novas = linhas.filter((l) => l.atual == null).length;
  const partes = [`${linhas.length} noites`];
  if (sobe) partes.push(`${sobe} sobem`);
  if (desce) partes.push(`${desce} descem`);
  if (novas) partes.push(`${novas} sem tarifa registrada`);
  return partes.join(", ") + ".";
}
