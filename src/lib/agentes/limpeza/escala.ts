/**
 * Escala de diaristas: quem chamar para cada limpeza, considerando
 * disponibilidade, bairro e carga do dia. Sem resposta em 2 horas, passa
 * para a próxima e avisa o humano.
 */

export interface Diarista {
  id: string;
  nome: string;
  tipo: string;
  ativo: boolean;
  bairros: string[];
  capacidadeDia: number;
  diasIndisponiveis: string[];
}

export interface CandidataRanqueada {
  diarista: Diarista;
  pontos: number;
  motivo: string;
}

export const PRAZO_RESPOSTA_HORAS = 2;

const normalizar = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

export function ranquearDiaristas(args: {
  data: string;
  bairro: string;
  diaristas: Diarista[];
  cargaNoDia: Map<string, number>; // limpezas já confirmadas ou convidadas no dia
  jaConvidadas: Set<string>; // não chamar de novo quem já recusou ou não respondeu
}): CandidataRanqueada[] {
  const bairro = normalizar(args.bairro);
  return args.diaristas
    .filter((d) => d.ativo && d.tipo === "diarista")
    .filter((d) => !args.jaConvidadas.has(d.id))
    .filter((d) => !d.diasIndisponiveis.includes(args.data))
    .filter((d) => (args.cargaNoDia.get(d.id) ?? 0) < d.capacidadeDia)
    .map((d) => {
      const carga = args.cargaNoDia.get(d.id) ?? 0;
      const doBairro = d.bairros.some((b) => normalizar(b) === bairro);
      const pontos = (doBairro ? 10 : 0) + (d.capacidadeDia - carga);
      const motivo = `${doBairro ? `atende ${args.bairro}` : "fora do bairro"}, ${carga}/${d.capacidadeDia} limpezas no dia`;
      return { diarista: d, pontos, motivo };
    })
    .sort((a, b) => b.pontos - a.pontos || a.diarista.nome.localeCompare(b.diarista.nome));
}

export function prazoDoConvite(enviadoEm: Date): string {
  return new Date(enviadoEm.getTime() + PRAZO_RESPOSTA_HORAS * 3600_000).toISOString();
}

const SIM = /^(sim|s|ok|okay|pode|posso|aceito|confirmo|confirmado|beleza|blz|fechado|combinado|vou|claro|yes)\b/;
const NAO = /^(nao|n|nao posso|nao vou|nao da|recuso|infelizmente|no)\b/;

/** Interpreta a resposta da diarista ao convite. */
export function interpretarResposta(texto: string): "aceito" | "recusado" | null {
  const t = normalizar(texto).replace(/[!.,👍]/g, " ").trim();
  if (NAO.test(t)) return "recusado";
  if (SIM.test(t) || /^👍/.test(texto.trim())) return "aceito";
  return null;
}

export function textoConvite(args: { nomeDiarista: string; imovel: string; bairro: string; data: string; inicio: string; fim: string; valor: number | null; link: string }) {
  const [, m, d] = args.data.split("-");
  const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Fortaleza" });
  return [
    `Oi, ${args.nomeDiarista.split(" ")[0]}! Tem limpeza no ${args.imovel} (${args.bairro}) dia ${d}/${m}, entre ${hora(args.inicio)} e ${hora(args.fim)}.`,
    args.valor != null ? `Valor: R$ ${args.valor.toFixed(2).replace(".", ",")}.` : null,
    `Pode fazer? Responda SIM ou NÃO.`,
    `Checklist e fotos: ${args.link}`,
  ].filter(Boolean).join("\n");
}
