/**
 * Contexto que o agente de atendimento enxerga: manual do imóvel, reserva e
 * histórico da conversa. Cada informação tem uma chave estável ("manual.wifi_senha")
 * que o agente precisa citar como fonte. Se não está aqui, ele não sabe.
 */

export interface ManualImovel {
  endereco?: string | null;
  como_chegar?: string | null;
  wifi_rede?: string | null;
  wifi_senha?: string | null;
  acesso_tipo?: string | null;
  acesso_instrucoes?: string | null;
  portaria?: string | null;
  garagem?: string | null;
  checkin_hora?: string | null;
  checkout_hora?: string | null;
  regras_condominio?: string | null;
  regras_casa?: string | null;
  lixo?: string | null;
  aparelhos?: { nome: string; instrucoes: string }[] | null;
  enxoval_amenidades?: string | null;
  dicas_regiao?: string | null;
  emergencia?: string | null;
  observacoes?: string | null;
}

export interface ContextoAtendimento {
  imovel: { id: string; nome: string; bairro?: string | null; cidade?: string | null };
  manual: ManualImovel | null;
  reserva: {
    id: string;
    checkin: string;
    checkout: string;
    hospede: string;
    numHospedes?: number | null;
    plataforma?: string | null;
    status: string;
  } | null;
  historico: { autor: "hospede" | "agente" | "humano" | "sistema"; texto: string; em: string }[];
  agora: string; // ISO
}

const ROTULOS: Record<string, string> = {
  endereco: "Endereço",
  como_chegar: "Como chegar",
  wifi_rede: "Rede wifi",
  wifi_senha: "Senha do wifi",
  acesso_tipo: "Tipo de acesso",
  acesso_instrucoes: "Instruções de acesso",
  portaria: "Portaria",
  garagem: "Garagem",
  checkin_hora: "Horário de check-in",
  checkout_hora: "Horário de check-out",
  regras_condominio: "Regras do condomínio",
  regras_casa: "Regras da casa",
  lixo: "Lixo",
  enxoval_amenidades: "Enxoval e amenidades",
  dicas_regiao: "Dicas da região",
  emergencia: "Emergência",
  observacoes: "Observações",
};

/** Todas as fontes citáveis, por chave. Campos vazios não entram. */
export function fontesDoContexto(ctx: ContextoAtendimento): Map<string, { rotulo: string; texto: string }> {
  const fontes = new Map<string, { rotulo: string; texto: string }>();
  const m = ctx.manual;
  if (m) {
    for (const [campo, rotulo] of Object.entries(ROTULOS)) {
      const v = m[campo as keyof ManualImovel];
      if (typeof v === "string" && v.trim()) fontes.set(`manual.${campo}`, { rotulo, texto: v.trim() });
    }
    (m.aparelhos ?? []).forEach((a, i) => {
      if (a?.nome && a?.instrucoes) fontes.set(`manual.aparelhos.${i}`, { rotulo: `Aparelho: ${a.nome}`, texto: a.instrucoes });
    });
  }
  const r = ctx.reserva;
  if (r) {
    fontes.set("reserva.checkin", { rotulo: "Data de entrada", texto: r.checkin });
    fontes.set("reserva.checkout", { rotulo: "Data de saída", texto: r.checkout });
    fontes.set("reserva.hospede", { rotulo: "Nome do hóspede", texto: r.hospede });
    if (r.numHospedes) fontes.set("reserva.num_hospedes", { rotulo: "Número de hóspedes", texto: String(r.numHospedes) });
    fontes.set("reserva.status", { rotulo: "Status da reserva", texto: r.status });
  }
  fontes.set("imovel.nome", { rotulo: "Imóvel", texto: ctx.imovel.nome });
  if (ctx.imovel.bairro) fontes.set("imovel.bairro", { rotulo: "Bairro", texto: ctx.imovel.bairro });
  return fontes;
}

/** Texto do contexto para o prompt, com a chave de cada fonte entre colchetes. */
export function contextoParaPrompt(ctx: ContextoAtendimento): string {
  const linhas: string[] = [];
  for (const [chave, f] of fontesDoContexto(ctx)) linhas.push(`[${chave}] ${f.rotulo}: ${f.texto}`);
  const hist = ctx.historico.slice(-12).map((h) => `${h.autor.toUpperCase()} (${h.em}): ${h.texto}`);
  return [
    "FONTES DISPONÍVEIS (cite pela chave entre colchetes):",
    linhas.join("\n") || "(nenhuma)",
    "",
    "HISTÓRICO RECENTE DA CONVERSA:",
    hist.join("\n") || "(primeira mensagem)",
    "",
    `Agora: ${ctx.agora}`,
  ].join("\n");
}
