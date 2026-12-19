/**
 * Acesso aos modelos do Claude atrás de uma interface, para que os agentes
 * sejam testáveis com um modelo simulado e nada dependa da chave da API
 * para compilar ou rodar os testes.
 *
 * Papéis (briefing): Sonnet para redação e preço, Haiku para triagem e
 * classificação, visão do Sonnet para o QA de fotos. Trocáveis por variável
 * de ambiente sem mexer em código.
 */
import type { z } from "zod";

export type PapelModelo = "triagem" | "redacao" | "visao";

export type Conteudo =
  | { tipo: "texto"; texto: string }
  | { tipo: "imagem_url"; url: string }
  | { tipo: "imagem_base64"; mediaType: "image/jpeg" | "image/png" | "image/webp"; dados: string };

export interface PedidoEstruturado<T> {
  papel: PapelModelo;
  sistema: string;
  conteudo: Conteudo[];
  schema: z.ZodType<T>;
  maxTokens?: number;
}

export interface ModeloIA {
  gerarEstruturado<T>(pedido: PedidoEstruturado<T>): Promise<T>;
}

export class ModeloRecusou extends Error {
  constructor(public readonly categoria: string | null) {
    super(`O modelo recusou o pedido${categoria ? ` (${categoria})` : ""}.`);
    this.name = "ModeloRecusou";
  }
}

export class ModeloNaoConfigurado extends Error {
  constructor() {
    super("ANTHROPIC_API_KEY não configurada: os agentes ficam desligados até a chave ser cadastrada na Vercel.");
    this.name = "ModeloNaoConfigurado";
  }
}

export function modelosDoAmbiente(env: Record<string, string | undefined> = process.env): Record<PapelModelo, string> {
  return {
    triagem: env.IA_MODELO_TRIAGEM ?? "claude-haiku-5-5",
    redacao: env.IA_MODELO_REDACAO ?? "claude-sonnet-5-5",
    visao: env.IA_MODELO_VISAO ?? "claude-sonnet-5-5",
  };
}

/**
 * Modelo simulado: responde com o que a função `responder` devolver para o
 * pedido. Guarda os pedidos para inspeção nos testes.
 */
export class ModeloSimulado implements ModeloIA {
  readonly pedidos: PedidoEstruturado<unknown>[] = [];
  constructor(private readonly responder: (pedido: PedidoEstruturado<unknown>) => unknown) {}

  async gerarEstruturado<T>(pedido: PedidoEstruturado<T>): Promise<T> {
    this.pedidos.push(pedido as PedidoEstruturado<unknown>);
    const bruto = await this.responder(pedido as PedidoEstruturado<unknown>);
    if (bruto instanceof Error) throw bruto;
    return pedido.schema.parse(bruto);
  }
}
