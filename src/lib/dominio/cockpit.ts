/**
 * Regras do cockpit: o que cada toque (aprovar, editar, rejeitar, assumir)
 * faz com o item da fila e qual caso de avaliação ele gera.
 */
import type { ResultadoCaso } from "./autonomia";

export type AcaoCockpit = "aprovar" | "editar" | "rejeitar" | "assumir";
export type StatusFila = "pendente" | "aprovado" | "editado" | "rejeitado" | "assumido" | "expirado";

export interface Decisao {
  status: StatusFila;
  conteudoFinal: string | null;
  resultadoCaso: ResultadoCaso;
  executar: boolean; // dispara o efeito (enviar mensagem, publicar tarifa...)
}

const normalizar = (s: string) => s.replace(/\s+/g, " ").trim();

export function decidir(acao: AcaoCockpit, proposto: string | null, textoEditado?: string | null): Decisao {
  switch (acao) {
    case "aprovar":
      return { status: "aprovado", conteudoFinal: proposto, resultadoCaso: "aprovado_sem_edicao", executar: true };
    case "editar": {
      const final = (textoEditado ?? "").trim();
      if (!final) throw new Error("Edição vazia: use rejeitar ou assumir.");
      // Editar sem mudar nada conta como aprovação sem edição (não pune a régua).
      const mudou = normalizar(final) !== normalizar(proposto ?? "");
      return {
        status: mudou ? "editado" : "aprovado",
        conteudoFinal: final,
        resultadoCaso: mudou ? "editado" : "aprovado_sem_edicao",
        executar: true,
      };
    }
    case "rejeitar":
      return { status: "rejeitado", conteudoFinal: null, resultadoCaso: "rejeitado", executar: false };
    case "assumir":
      return { status: "assumido", conteudoFinal: null, resultadoCaso: "assumido", executar: false };
  }
}

export interface FonteFila {
  chave: string;
  rotulo: string;
  trecho: string;
}

export interface NovoItemFila {
  tipo: "mensagem" | "tarifa" | "limpeza" | "alerta";
  categoria: string;
  prioridade: 0 | 1 | 2 | 3;
  risco: "baixo" | "medio" | "alto";
  titulo: string;
  resumo?: string | null;
  motivo: string;
  fontes?: FonteFila[];
  imovelId?: string | null;
  reservaId?: string | null;
  entidade?: string | null;
  entidadeId?: string | null;
  conteudoProposto?: string | null;
  agente: string;
  dados?: Record<string, unknown>;
}

export function itemParaLinha(i: NovoItemFila) {
  return {
    tipo: i.tipo,
    categoria: i.categoria,
    prioridade: i.prioridade,
    risco: i.risco,
    titulo: i.titulo,
    resumo: i.resumo ?? null,
    motivo: i.motivo,
    fontes: i.fontes ?? [],
    imovel_id: i.imovelId ?? null,
    reserva_id: i.reservaId ?? null,
    entidade: i.entidade ?? null,
    entidade_id: i.entidadeId ?? null,
    conteudo_proposto: i.conteudoProposto ?? null,
    agente: i.agente,
    dados: i.dados ?? {},
  };
}
