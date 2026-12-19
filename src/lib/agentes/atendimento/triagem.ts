/**
 * Triagem determinística, antes de qualquer modelo. Palavras de emergência,
 * reclamação, dinheiro e dano forçam a categoria e o risco, mesmo que o
 * modelo classifique diferente. É a rede de segurança: barata, auditável e
 * testada. Português, inglês e espanhol (o público de João Pessoa).
 */
import type { CategoriaAtendimento, Risco } from "./categorias";

interface Regra {
  categoria: CategoriaAtendimento;
  risco: Risco;
  padrao: RegExp;
}

const sem = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const REGRAS: Regra[] = [
  {
    categoria: "atendimento.emergencia",
    risco: "alto",
    padrao: /\b(incendio|fogo|fumaca|cheiro de gas|vazamento de gas|gas vazando|inunda|alagad|alagou|choque eletrico|curto.?circuito|assalt|roub|invadi|arrombad|socorro|ambulancia|samu|bombeiro|policia|desmai|ferid|sangr|emergencia|emergency|fire|smoke|gas leak|flood|robbed|break.?in|ambulance|help me|incendio|humo|fuga de gas|inundacion|me robaron|ayuda)\b/,
  },
  {
    categoria: "atendimento.emergencia",
    risco: "alto",
    padrao: /\b(trancad[oa] (do lado de )?fora|nao consigo entrar|nao abre a porta|porta nao abre|locked out|can'?t get in|no puedo entrar)\b/,
  },
  {
    categoria: "atendimento.financeiro",
    risco: "alto",
    padrao: /\b(reembols|estorn|devolu[cç]ao do dinheiro|devolver o dinheiro|desconto|abatimento|cobran[cç]a|cobrad[oa] a mais|cancelar a reserva|cancelamento|refund|discount|charge|chargeback|cancel( my)? (the )?reservation|reembolso|descuento)/,
  },
  {
    categoria: "atendimento.dano",
    risco: "alto",
    padrao: /\b(quebr(ei|ou|ado|ada)|danific|estragu|manch(ei|ou)|rasg(ei|ou)|broke|broken|damaged|stain|rompi|roto|da[nñ]ado)/,
  },
  {
    categoria: "atendimento.reclamacao",
    risco: "alto",
    padrao: /\b(sujo|suja|sujeira|imundo|nojent|barata|baratas|rato|percevejo|mofo|fedor|fedendo|cheiro ruim|horrivel|pessim|absurdo|inaceitavel|decepcion|propaganda enganosa|vou avaliar mal|avaliacao negativa|reclama|insatisfeit|nao funciona nada|barulho|vizinho|dirty|cockroach|bed ?bugs?|mold|terrible|awful|unacceptable|disappointed|complain|bad review|noise|sucio|cucaracha|horrible|queja)/,
  },
];

export interface ResultadoTriagem {
  categoria: CategoriaAtendimento;
  risco: Risco;
  gatilho: string;
}

export function triagemPorRegras(texto: string): ResultadoTriagem | null {
  const t = sem(texto);
  for (const r of REGRAS) {
    const m = t.match(r.padrao);
    if (m) return { categoria: r.categoria, risco: r.risco, gatilho: m[0] };
  }
  return null;
}
