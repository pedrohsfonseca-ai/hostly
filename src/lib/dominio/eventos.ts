/** Toda ação de agente, humano ou sistema vira um evento com autor, motivo e fonte. */
export interface NovoEvento {
  entidade: string;
  entidadeId?: string | null;
  tipo: string;
  autorTipo: "agente" | "humano" | "sistema";
  autor?: string | null;
  motivo?: string | null;
  fonte?: string | null;
  dados?: Record<string, unknown>;
}

export interface RegistroDeEventos {
  registrar(evento: NovoEvento): Promise<void>;
}

/** Converte para o formato da tabela `eventos`. */
export function eventoParaLinha(e: NovoEvento) {
  return {
    entidade: e.entidade,
    entidade_id: e.entidadeId ?? null,
    tipo: e.tipo,
    autor_tipo: e.autorTipo,
    autor: e.autor ?? null,
    motivo: e.motivo ?? null,
    fonte: e.fonte ?? null,
    dados: e.dados ?? {},
  };
}
