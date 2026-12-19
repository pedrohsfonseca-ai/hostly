import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { BetaContentBlockParam } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import {
  ModeloNaoConfigurado,
  ModeloRecusou,
  modelosDoAmbiente,
  type Conteudo,
  type ModeloIA,
  type PapelModelo,
  type PedidoEstruturado,
} from "./modelo";

function paraBloco(c: Conteudo): BetaContentBlockParam {
  switch (c.tipo) {
    case "texto":
      return { type: "text", text: c.texto };
    case "imagem_url":
      return { type: "image", source: { type: "url", url: c.url } };
    case "imagem_base64":
      return { type: "image", source: { type: "base64", media_type: c.mediaType, data: c.dados } };
  }
}

// Triagem é classificação curta: esforço baixo. Redação e visão: médio.
const ESFORCO: Record<PapelModelo, "low" | "medium"> = { triagem: "low", redacao: "medium", visao: "medium" };

/**
 * Implementação real com o SDK oficial da Anthropic e saída estruturada
 * validada por Zod. Nos modelos Sonnet, liga o fallback do servidor para
 * recusas (beta server-side-fallback); o Haiku não tem fallback.
 */
export class ModeloClaude implements ModeloIA {
  private readonly cliente: Anthropic;
  private readonly modelos = modelosDoAmbiente();

  constructor(apiKey = process.env.ANTHROPIC_API_KEY) {
    if (!apiKey) throw new ModeloNaoConfigurado();
    this.cliente = new Anthropic({ apiKey });
  }

  async gerarEstruturado<T>(pedido: PedidoEstruturado<T>): Promise<T> {
    const modelo = this.modelos[pedido.papel];
    const comFallback = modelo.startsWith("claude-sonnet") || modelo.startsWith("claude-opus") || modelo.startsWith("claude-fable");
    const resposta = await this.cliente.beta.messages.parse({
      model: modelo,
      max_tokens: pedido.maxTokens ?? 4000,
      system: pedido.sistema,
      messages: [{ role: "user", content: pedido.conteudo.map(paraBloco) }],
      output_config: { effort: ESFORCO[pedido.papel], format: betaZodOutputFormat(pedido.schema) },
      ...(comFallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
    });
    if (resposta.stop_reason === "refusal") {
      throw new ModeloRecusou(resposta.stop_details?.category ?? null);
    }
    if (resposta.parsed_output == null) {
      throw new Error(`Resposta do modelo fora do formato (stop_reason=${resposta.stop_reason}).`);
    }
    return resposta.parsed_output as T;
  }
}

let instancia: ModeloIA | null = null;
export function modeloPadrao(): ModeloIA {
  instancia ??= new ModeloClaude();
  return instancia;
}
