/**
 * Agente de atendimento: lê a mensagem, monta o contexto, classifica intenção
 * e risco e gera um rascunho com a fonte citada. Nunca envia: devolve o que
 * deve entrar na fila do cockpit.
 *
 * Fluxo:
 *  1. Triagem por regras (emergência, reclamação, dinheiro, dano).
 *  2. Classificação pelo modelo de triagem (Haiku). O risco final é o maior
 *     dos dois; a categoria das regras prevalece.
 *  3. Categorias que sempre exigem humano: vai direto com resumo e uma
 *     resposta curta de acolhimento em rascunho, prioridade urgente.
 *  4. Demais: o modelo de redação (Sonnet) responde citando fontes. Toda
 *     fonte citada é conferida contra o contexto. Sem fonte válida, escala.
 */
import { z } from "zod";
import type { ModeloIA } from "@/lib/ia/modelo";
import { ModeloRecusou } from "@/lib/ia/modelo";
import {
  CATEGORIAS_ATENDIMENTO,
  exigeHumano,
  maiorRisco,
  type CategoriaAtendimento,
  type Risco,
} from "./categorias";
import { contextoParaPrompt, fontesDoContexto, type ContextoAtendimento } from "./contexto";
import { triagemPorRegras } from "./triagem";

export const NOME_AGENTE = "atendimento-v1";

export interface FonteCitada {
  chave: string;
  rotulo: string;
  trecho: string;
}

export interface ResultadoAtendimento {
  acao: "rascunho" | "escalar";
  categoria: CategoriaAtendimento;
  risco: Risco;
  prioridade: 0 | 1 | 2 | 3;
  idioma: string;
  resumo: string;
  motivo: string;
  resposta: string;
  fontes: FonteCitada[];
}

const SchemaTriagem = z.object({
  categoria: z.enum(CATEGORIAS_ATENDIMENTO),
  risco: z.enum(["baixo", "medio", "alto"]),
  idioma: z.string().describe("Código ISO 639-1 do idioma do hóspede, ex.: pt, en, es"),
  resumo: z.string().describe("Resumo de uma linha, em português, do que o hóspede quer"),
});

const SchemaResposta = z.object({
  tem_fonte: z.boolean().describe("true só se TODA informação da resposta estiver nas fontes"),
  resposta: z.string().describe("Mensagem pronta para o hóspede, no idioma dele"),
  fontes: z.array(z.string()).describe("Chaves das fontes usadas, ex.: manual.wifi_senha"),
  motivo: z.string().describe("Uma linha, em português, explicando a resposta para o aprovador"),
});

export const PROMPT_TRIAGEM = `Você classifica mensagens de hóspedes de uma gestora de aluguel por temporada em João Pessoa (Yield).
Categorias:
- atendimento.wifi: rede ou senha do wifi
- atendimento.acesso: como entrar, fechadura, chave, portaria, garagem
- atendimento.checkin_checkout: horários de entrada e saída, early check-in, late check-out
- atendimento.regras: regras do condomínio ou da casa (piscina, festa, pet, fumar, visitas)
- atendimento.aparelhos: uso de ar-condicionado, TV, fogão, máquina, chuveiro
- atendimento.local: dicas da região, restaurantes, praia, mercado, transporte
- atendimento.geral: outras dúvidas ou agradecimentos
- atendimento.reclamacao: reclamação, insatisfação, conflito, barulho
- atendimento.emergencia: risco físico, incêndio, gás, inundação, invasão, hóspede trancado do lado de fora
- atendimento.financeiro: reembolso, desconto, cobrança, cancelamento
- atendimento.dano: algo quebrado ou danificado
Risco: alto para emergência, reclamação, dinheiro e dano; médio se houver dúvida ou irritação; baixo para dúvida simples.`;

export const PROMPT_RESPOSTA = `Você é o atendimento da Yield, gestora de aluguel por temporada em João Pessoa.
Escreva a resposta ao hóspede usando SOMENTE as fontes fornecidas. Regras:
- Nunca invente informação. Se a resposta não estiver nas fontes, responda tem_fonte=false.
- Cite em "fontes" a chave de cada fonte usada.
- Responda no idioma do hóspede, com tom cordial, direto e curto (até 4 frases). Sem emojis em excesso.
- Não prometa nada sobre dinheiro, desconto, reembolso, horário especial ou exceção a regra: isso é decisão humana.
- Não use travessões.`;

const ACOLHIMENTO: Record<string, string> = {
  pt: "Olá! Recebemos sua mensagem e já estamos cuidando disso. Um responsável da Yield vai falar com você em instantes.",
  en: "Hi! We got your message and are on it. Someone from Yield will get back to you shortly.",
  es: "¡Hola! Recibimos tu mensaje y ya lo estamos atendiendo. Alguien de Yield te responderá en breve.",
};

function acolhimento(idioma: string) {
  return ACOLHIMENTO[idioma] ?? ACOLHIMENTO.pt;
}

export async function atenderMensagem(args: {
  texto: string;
  contexto: ContextoAtendimento;
  modelo: ModeloIA;
}): Promise<ResultadoAtendimento> {
  const { texto, contexto, modelo } = args;
  const regra = triagemPorRegras(texto);
  const promptContexto = contextoParaPrompt(contexto);

  let triagem: z.infer<typeof SchemaTriagem>;
  try {
    triagem = await modelo.gerarEstruturado({
      papel: "triagem",
      sistema: PROMPT_TRIAGEM,
      conteudo: [{ tipo: "texto", texto: `${promptContexto}\n\nMENSAGEM NOVA DO HÓSPEDE:\n${texto}` }],
      schema: SchemaTriagem,
      maxTokens: 1000,
    });
  } catch (e) {
    // Sem modelo (chave ausente, recusa, falha): ninguém fica sem resposta, vai para humano.
    return escalar({
      categoria: regra?.categoria ?? "atendimento.geral",
      risco: regra?.risco ?? "medio",
      idioma: "pt",
      resumo: texto.slice(0, 140),
      motivo: `Triagem automática indisponível (${e instanceof Error ? e.message : "erro"}). Revisar manualmente.`,
    });
  }

  const categoria = regra?.categoria ?? triagem.categoria;
  const risco = maiorRisco(regra?.risco ?? "baixo", triagem.risco);

  if (exigeHumano(categoria) || risco === "alto") {
    return escalar({
      categoria,
      risco,
      idioma: triagem.idioma,
      resumo: triagem.resumo,
      motivo: regra
        ? `Gatilho "${regra.gatilho}": ${categoria.replace("atendimento.", "")} sempre vai para humano.`
        : `Classificado como ${categoria.replace("atendimento.", "")} com risco ${risco}.`,
    });
  }

  let resposta: z.infer<typeof SchemaResposta>;
  try {
    resposta = await modelo.gerarEstruturado({
      papel: "redacao",
      sistema: PROMPT_RESPOSTA,
      conteudo: [{ tipo: "texto", texto: `${promptContexto}\n\nIdioma do hóspede: ${triagem.idioma}\n\nMENSAGEM NOVA DO HÓSPEDE:\n${texto}` }],
      schema: SchemaResposta,
      maxTokens: 2000,
    });
  } catch (e) {
    return escalar({
      categoria, risco: maiorRisco(risco, "medio"), idioma: triagem.idioma, resumo: triagem.resumo,
      motivo: e instanceof ModeloRecusou ? "O modelo recusou responder. Revisar manualmente." : "Falha ao redigir resposta. Revisar manualmente.",
    });
  }

  const disponiveis = fontesDoContexto(contexto);
  const citadas = [...new Set(resposta.fontes)];
  const invalidas = citadas.filter((c) => !disponiveis.has(c));
  if (!resposta.tem_fonte || citadas.length === 0 || invalidas.length > 0) {
    return escalar({
      categoria, risco: maiorRisco(risco, "medio"), idioma: triagem.idioma, resumo: triagem.resumo,
      motivo: invalidas.length
        ? `Rascunho citou fonte inexistente (${invalidas.join(", ")}). Sem fonte, não responde.`
        : "A informação não está no manual nem na reserva. Sem fonte, não responde: complete o manual ou responda à mão.",
    });
  }

  return {
    acao: "rascunho",
    categoria,
    risco,
    prioridade: risco === "medio" ? 1 : 2,
    idioma: triagem.idioma,
    resumo: triagem.resumo,
    motivo: resposta.motivo,
    resposta: resposta.resposta,
    fontes: citadas.map((chave) => ({ chave, rotulo: disponiveis.get(chave)!.rotulo, trecho: disponiveis.get(chave)!.texto.slice(0, 200) })),
  };
}

function escalar(a: { categoria: CategoriaAtendimento; risco: Risco; idioma: string; resumo: string; motivo: string }): ResultadoAtendimento {
  const urgente = a.categoria === "atendimento.emergencia";
  return {
    acao: "escalar",
    categoria: a.categoria,
    risco: a.risco,
    prioridade: urgente ? 0 : a.risco === "alto" ? 1 : 2,
    idioma: a.idioma,
    resumo: a.resumo,
    motivo: a.motivo,
    resposta: acolhimento(a.idioma),
    fontes: [],
  };
}
