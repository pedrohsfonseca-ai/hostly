/**
 * Mensagens programadas por etapa da estadia. Textos montados a partir do
 * manual e da reserva (sem modelo: previsível, barato e com fonte). Todas
 * nascem em rascunho e entram na fila do cockpit perto da hora de envio.
 */
import { diferencaEmDias, instanteLocal, somarDias } from "@/lib/dominio/datas";
import type { ManualImovel } from "./contexto";

export type Etapa =
  | "confirmacao"
  | "tres_dias_antes"
  | "vespera"
  | "checkin"
  | "dia_2"
  | "vespera_saida"
  | "pos_estadia";

export const ORDEM_ETAPAS: Etapa[] = ["confirmacao", "tres_dias_antes", "vespera", "checkin", "dia_2", "vespera_saida", "pos_estadia"];

export interface MensagemProgramada {
  etapa: Etapa;
  agendadaPara: string; // ISO
  texto: string;
  fontes: string[];
  pendencias: string[]; // o que falta no manual para a mensagem ficar completa
}

interface Entrada {
  reserva: { checkin: string; checkout: string; hospede: string; criadaEm: string };
  imovelNome: string;
  manual: ManualImovel | null;
  agora: string; // ISO
}

function primeiroNome(nome: string) {
  const n = nome.trim().split(/\s+/)[0] ?? "";
  return /^h[óo]spede$/i.test(n) || /indispon/i.test(nome) ? "" : n;
}

function dataCurta(data: string) {
  const [, m, d] = data.split("-");
  return `${d}/${m}`;
}

export function planejarMensagensProgramadas(e: Entrada): MensagemProgramada[] {
  const { reserva, manual: m, imovelNome, agora } = e;
  const nome = primeiroNome(reserva.hospede);
  const ola = nome ? `Olá, ${nome}!` : "Olá!";
  const checkinHora = m?.checkin_hora || "15:00";
  const checkoutHora = m?.checkout_hora || "11:00";
  const noites = diferencaEmDias(reserva.checkin, reserva.checkout);
  const lista: MensagemProgramada[] = [];

  const add = (etapa: Etapa, agendadaPara: string, texto: string, fontes: string[], pendencias: string[] = []) =>
    lista.push({ etapa, agendadaPara, texto, fontes, pendencias });

  add(
    "confirmacao",
    reserva.criadaEm,
    `${ola} Sua reserva no ${imovelNome} está confirmada de ${dataCurta(reserva.checkin)} a ${dataCurta(reserva.checkout)}. Eu sou da Yield e vou acompanhar sua estadia por aqui. Qualquer dúvida, é só chamar.`,
    ["reserva.checkin", "reserva.checkout", "imovel.nome"],
  );

  add(
    "tres_dias_antes",
    instanteLocal(somarDias(reserva.checkin, -3), "10:00"),
    `${ola} Faltam 3 dias para sua chegada. O check-in é a partir das ${checkinHora}.${m?.endereco ? ` Endereço: ${m.endereco}.` : ""}${m?.como_chegar ? ` ${m.como_chegar}` : ""} Vai precisar de algo para a chegada?`,
    ["manual.checkin_hora", ...(m?.endereco ? ["manual.endereco"] : []), ...(m?.como_chegar ? ["manual.como_chegar"] : [])],
    m?.endereco ? [] : ["endereço"],
  );

  const pendenciasAcesso = [...(m?.acesso_instrucoes ? [] : ["instruções de acesso"]), ...(m?.wifi_senha ? [] : ["senha do wifi"])];
  add(
    "vespera",
    instanteLocal(somarDias(reserva.checkin, -1), "18:00"),
    [
      `${ola} Amanhã é dia de chegada. Seguem as informações de acesso:`,
      m?.acesso_instrucoes ? `Entrada: ${m.acesso_instrucoes}` : "Entrada: [PREENCHER INSTRUÇÕES DE ACESSO]",
      m?.portaria ? `Portaria: ${m.portaria}` : null,
      m?.garagem ? `Garagem: ${m.garagem}` : null,
      m?.wifi_rede && m?.wifi_senha ? `Wifi: rede ${m.wifi_rede}, senha ${m.wifi_senha}` : null,
      `Check-in a partir das ${checkinHora}. Boa viagem!`,
    ].filter(Boolean).join("\n"),
    ["manual.acesso_instrucoes", "manual.portaria", "manual.garagem", "manual.wifi_rede", "manual.wifi_senha", "manual.checkin_hora"].filter(
      (k) => Boolean(m?.[k.replace("manual.", "") as keyof ManualImovel]),
    ),
    pendenciasAcesso,
  );

  add(
    "checkin",
    instanteLocal(reserva.checkin, checkinHora),
    `${ola} Seja bem-vindo(a) ao ${imovelNome}! Deu tudo certo na chegada? Se precisar de qualquer coisa, estou por aqui.`,
    ["imovel.nome", "manual.checkin_hora"],
  );

  if (noites >= 2) {
    add(
      "dia_2",
      instanteLocal(somarDias(reserva.checkin, 1), "10:00"),
      `${ola} Passando para saber se está tudo certo com o apartamento. Se algo não estiver perfeito, me conte que a gente resolve.`,
      [],
    );
  }

  if (somarDias(reserva.checkout, -1) > reserva.checkin) {
    add(
      "vespera_saida",
      instanteLocal(somarDias(reserva.checkout, -1), "18:00"),
      `${ola} Amanhã é dia de saída: o check-out é até as ${checkoutHora}.${m?.lixo ? ` Sobre o lixo: ${m.lixo}` : ""} Basta deixar as chaves como encontrou. Obrigado pela estadia!`,
      ["manual.checkout_hora", ...(m?.lixo ? ["manual.lixo"] : [])],
    );
  }

  add(
    "pos_estadia",
    instanteLocal(somarDias(reserva.checkout, 1), "11:00"),
    `${ola} Obrigado por ficar com a gente no ${imovelNome}. Esperamos que tenha sido uma ótima estadia e que volte sempre a João Pessoa!`,
    ["imovel.nome"],
  );

  // Etapas cujo horário já passou não são programadas, exceto a confirmação
  // de uma reserva feita nas últimas 24 horas.
  const limiteConfirmacao = new Date(Date.parse(agora) - 24 * 3600_000).toISOString();
  return lista.filter((x) => (x.etapa === "confirmacao" ? x.agendadaPara >= limiteConfirmacao : x.agendadaPara > agora));
}
