/**
 * QA da limpeza por visão: cada foto enviada é comparada com a foto de
 * referência do mesmo cômodo (cama, toalhas, lixo, kit de amenidades,
 * limpeza geral). Falha grave bloqueia o "pronto" e pede correção.
 */
import { z } from "zod";
import type { Conteudo, ModeloIA } from "@/lib/ia/modelo";

export const NOME_AGENTE_QA = "qa-limpeza-v1";

export const ITENS_VERIFICADOS = ["cama", "toalhas", "lixo", "amenidades", "limpeza_geral", "organizacao"] as const;

export const SchemaQAFoto = z.object({
  foto_corresponde_ao_comodo: z.boolean().describe("false se a foto não mostra o cômodo da referência ou está ilegível"),
  falhas: z.array(
    z.object({
      item: z.enum(ITENS_VERIFICADOS),
      gravidade: z.enum(["grave", "leve"]),
      descricao: z.string().describe("Em português, curto e acionável para a diarista"),
    }),
  ),
});
export type QAFoto = z.infer<typeof SchemaQAFoto>;

export const PROMPT_QA = `Você faz o controle de qualidade da limpeza de apartamentos de aluguel por temporada.
Compare a FOTO DA LIMPEZA com a FOTO DE REFERÊNCIA do mesmo cômodo, que mostra o padrão esperado.
Verifique: cama feita e lisa como na referência; toalhas limpas, dobradas e na quantidade da referência; lixeiras vazias;
kit de amenidades reposto; ausência de sujeira, cabelo, manchas, louça suja ou objetos esquecidos; organização igual à referência.
Gravidade:
- grave: hóspede perceberia e reclamaria (cama desfeita, lixo cheio, sujeira visível, toalha faltando, louça suja, objeto de hóspede anterior)
- leve: detalhe estético (almofada fora do lugar, toalha dobrada diferente)
Se a foto não corresponder ao cômodo ou estiver escura ou borrada demais para avaliar, marque foto_corresponde_ao_comodo=false.
Não invente falhas que não estejam visíveis. Sem travessões.`;

export interface EntradaQA {
  comodo: string;
  descricaoReferencia: string | null;
  referencia: Conteudo; // imagem
  foto: Conteudo; // imagem
}

export interface ResultadoQAComodo {
  comodo: string;
  ok: boolean;
  falhas: QAFoto["falhas"];
  motivo: string;
}

export function avaliarFoto(comodo: string, qa: QAFoto): ResultadoQAComodo {
  if (!qa.foto_corresponde_ao_comodo) {
    return { comodo, ok: false, falhas: [{ item: "organizacao", gravidade: "grave", descricao: "Foto não mostra o cômodo ou está ilegível: tire de novo, no mesmo ângulo da referência." }], motivo: "Foto inválida" };
  }
  const graves = qa.falhas.filter((f) => f.gravidade === "grave");
  return {
    comodo,
    ok: graves.length === 0,
    falhas: qa.falhas,
    motivo: graves.length ? graves.map((f) => f.descricao).join("; ") : qa.falhas.length ? `Detalhes: ${qa.falhas.map((f) => f.descricao).join("; ")}` : "Conforme a referência",
  };
}

export interface ResultadoQA {
  aprovado: boolean;
  comodos: ResultadoQAComodo[];
  faltando: string[]; // cômodos da referência sem foto
  resumo: string;
}

/** Consolida: aprovado só se todos os cômodos da referência têm foto e nenhuma falha grave. */
export function consolidarQA(comodosReferencia: string[], resultados: ResultadoQAComodo[]): ResultadoQA {
  const comFoto = new Set(resultados.map((r) => r.comodo));
  const faltando = comodosReferencia.filter((c) => !comFoto.has(c));
  const reprovados = resultados.filter((r) => !r.ok);
  const aprovado = faltando.length === 0 && reprovados.length === 0;
  const partes = [
    ...reprovados.map((r) => `${r.comodo}: ${r.motivo}`),
    ...(faltando.length ? [`Faltam fotos de: ${faltando.join(", ")}`] : []),
  ];
  return { aprovado, comodos: resultados, faltando, resumo: aprovado ? "Todos os cômodos conforme a referência." : partes.join(" | ") };
}

export async function rodarQA(modelo: ModeloIA, entradas: EntradaQA[], comodosReferencia: string[]): Promise<ResultadoQA> {
  const resultados: ResultadoQAComodo[] = [];
  for (const e of entradas) {
    try {
      const qa = await modelo.gerarEstruturado({
        papel: "visao",
        sistema: PROMPT_QA,
        conteudo: [
          { tipo: "texto", texto: `Cômodo: ${e.comodo}${e.descricaoReferencia ? `\nPadrão esperado: ${e.descricaoReferencia}` : ""}\n\nFOTO DE REFERÊNCIA:` },
          e.referencia,
          { tipo: "texto", texto: "FOTO DA LIMPEZA:" },
          e.foto,
        ],
        schema: SchemaQAFoto,
        maxTokens: 2000,
      });
      resultados.push(avaliarFoto(e.comodo, qa));
    } catch (err) {
      // Sem QA automático, não aprova sozinho: fica para o humano olhar.
      resultados.push({ comodo: e.comodo, ok: false, falhas: [], motivo: `QA automático indisponível (${err instanceof Error ? err.message : "erro"}): revisar a foto.` });
    }
  }
  return consolidarQA(comodosReferencia, resultados);
}
