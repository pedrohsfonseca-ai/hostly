/**
 * Leitura do mercado a partir da série histórica do comp set.
 *
 * Tudo aqui é função pura sobre linhas de `mercado_coletas`, para ser testado
 * sem banco e reaproveitado no painel e no motor de preço.
 */

export interface LinhaColeta {
  concorrenteId: string;
  coletadoEm: string; // AAAA-MM-DD (dia em que o robô olhou)
  data: string; // AAAA-MM-DD (noite futura)
  disponivel: boolean;
  preco: number | null;
}

export interface MercadoDoDia {
  data: string;
  /** Fração de anúncios do comp set ocupados na noite (0 a 1). */
  ocupacao: number;
  /** Anúncios com leitura para esta noite. */
  amostra: number;
  /** Mediana dos preços dos anúncios ainda disponíveis (o preço que disputa o hóspede). */
  medianaDisponiveis: number | null;
  /** Mediana de todos os preços vistos para a noite, disponíveis ou não. */
  medianaGeral: number | null;
  /** Preços disponíveis, ordenados, para calcular percentil. */
  precosDisponiveis: number[];
}

export function mediana(valores: number[]): number | null {
  if (valores.length === 0) return null;
  const v = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(v.length / 2);
  return v.length % 2 ? v[meio] : (v[meio - 1] + v[meio]) / 2;
}

/**
 * Percentil do valor dentro da lista (0 a 100): fração de preços abaixo dele,
 * contando empates pela metade. Sem lista, devolve null.
 */
export function percentil(valor: number, lista: number[]): number | null {
  if (lista.length === 0) return null;
  let abaixo = 0;
  let iguais = 0;
  for (const p of lista) {
    if (p < valor) abaixo++;
    else if (p === valor) iguais++;
  }
  return Math.round(((abaixo + iguais / 2) / lista.length) * 1000) / 10;
}

/** Fica só com a leitura mais recente de cada anúncio para cada noite. */
export function ultimaLeitura(linhas: LinhaColeta[]): LinhaColeta[] {
  const porChave = new Map<string, LinhaColeta>();
  for (const l of linhas) {
    const chave = `${l.concorrenteId}|${l.data}`;
    const atual = porChave.get(chave);
    if (!atual || l.coletadoEm > atual.coletadoEm) porChave.set(chave, l);
  }
  return [...porChave.values()];
}

/** Ocupação de mercado e preços de referência por noite futura. */
export function mercadoPorData(linhas: LinhaColeta[]): Map<string, MercadoDoDia> {
  const porData = new Map<string, LinhaColeta[]>();
  for (const l of ultimaLeitura(linhas)) {
    const lista = porData.get(l.data) ?? [];
    lista.push(l);
    porData.set(l.data, lista);
  }
  // Preço visto por anúncio/noite em qualquer coleta: quem já fechou some do
  // calendário com preço, mas o histórico guarda o último preço anunciado.
  const ultimoPrecoVisto = new Map<string, { em: string; preco: number }>();
  for (const l of linhas) {
    if (l.preco == null) continue;
    const chave = `${l.concorrenteId}|${l.data}`;
    const atual = ultimoPrecoVisto.get(chave);
    if (!atual || l.coletadoEm > atual.em) ultimoPrecoVisto.set(chave, { em: l.coletadoEm, preco: l.preco });
  }

  const resultado = new Map<string, MercadoDoDia>();
  for (const [data, lista] of porData) {
    const ocupados = lista.filter((l) => !l.disponivel).length;
    const precosDisponiveis = lista
      .filter((l) => l.disponivel && l.preco != null)
      .map((l) => l.preco as number)
      .sort((a, b) => a - b);
    const todos = lista
      .map((l) => ultimoPrecoVisto.get(`${l.concorrenteId}|${data}`)?.preco)
      .filter((p): p is number => p != null);
    resultado.set(data, {
      data,
      ocupacao: lista.length ? ocupados / lista.length : 0,
      amostra: lista.length,
      medianaDisponiveis: mediana(precosDisponiveis),
      medianaGeral: mediana(todos),
      precosDisponiveis,
    });
  }
  return resultado;
}

export interface ConcorrenteComPredio {
  id: string;
  predio: string | null;
}

export interface ReceitaPredio {
  predio: string;
  anuncios: number;
  noitesVendidas: number;
  receitaEstimada: number;
  diariaMedia: number | null;
}

/**
 * Receita estimada por prédio no período [de, ate).
 *
 * Uma noite conta como vendida quando o anúncio estava disponível com preço
 * numa coleta anterior e aparece ocupado na leitura mais recente. Usa o último
 * preço anunciado antes de fechar. Bloqueios do anfitrião também somem do
 * calendário, então o número é uma estimativa (tende a superestimar um pouco).
 */
export function receitaPorPredio(
  concorrentes: ConcorrenteComPredio[],
  linhas: LinhaColeta[],
  de: string,
  ate: string,
): ReceitaPredio[] {
  const predioDe = new Map(concorrentes.map((c) => [c.id, c.predio?.trim() || "Sem prédio"]));
  const noPeriodo = linhas.filter((l) => l.data >= de && l.data < ate && predioDe.has(l.concorrenteId));

  const ultimoDisponivel = new Map<string, { em: string; preco: number }>();
  for (const l of noPeriodo) {
    if (!l.disponivel || l.preco == null) continue;
    const chave = `${l.concorrenteId}|${l.data}`;
    const atual = ultimoDisponivel.get(chave);
    if (!atual || l.coletadoEm > atual.em) ultimoDisponivel.set(chave, { em: l.coletadoEm, preco: l.preco });
  }

  const acumulado = new Map<string, { anuncios: Set<string>; noites: number; receita: number }>();
  for (const c of concorrentes) {
    const p = predioDe.get(c.id)!;
    const a = acumulado.get(p) ?? { anuncios: new Set<string>(), noites: 0, receita: 0 };
    a.anuncios.add(c.id);
    acumulado.set(p, a);
  }
  for (const l of ultimaLeitura(noPeriodo)) {
    if (l.disponivel) continue;
    const visto = ultimoDisponivel.get(`${l.concorrenteId}|${l.data}`);
    if (!visto || visto.em >= l.coletadoEm) continue;
    const a = acumulado.get(predioDe.get(l.concorrenteId)!)!;
    a.noites++;
    a.receita += visto.preco;
  }

  return [...acumulado.entries()]
    .map(([predio, a]) => ({
      predio,
      anuncios: a.anuncios.size,
      noitesVendidas: a.noites,
      receitaEstimada: Math.round(a.receita * 100) / 100,
      diariaMedia: a.noites ? Math.round((a.receita / a.noites) * 100) / 100 : null,
    }))
    .sort((x, y) => y.receitaEstimada - x.receitaEstimada);
}
