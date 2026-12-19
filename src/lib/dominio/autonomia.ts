/**
 * Régua de autonomia.
 *
 * Tudo começa em rascunho, esperando aprovação humana. Uma categoria fica
 * apta a ser automática quando passa do limiar de aprovação sem edição
 * (90%) em pelo menos N casos (50). A régua é por categoria: wifi pode ficar
 * automático em uma semana; reembolso nunca fica.
 *
 * Mesmo com a categoria em 'automatico', nada sai sozinho enquanto a trava
 * global AGENTES_AUTONOMIA_LIBERADA não estiver ligada (fica desligada até
 * 02/01/2027, decisão do Pedro).
 */

export interface RegraAutonomia {
  categoria: string;
  modo: "rascunho" | "automatico";
  nuncaAutomatico: boolean;
  minimoCasos: number;
  limiarSemEdicao: number; // 0..1
}

export type ResultadoCaso = "aprovado_sem_edicao" | "editado" | "rejeitado" | "assumido";

export interface DesempenhoCategoria {
  casos: number;
  semEdicao: number;
  taxaSemEdicao: number | null;
  apta: boolean;
  faltamCasos: number;
}

export function avaliarDesempenho(regra: RegraAutonomia, resultados: ResultadoCaso[]): DesempenhoCategoria {
  const casos = resultados.length;
  const semEdicao = resultados.filter((r) => r === "aprovado_sem_edicao").length;
  const taxa = casos ? semEdicao / casos : null;
  const faltamCasos = Math.max(0, regra.minimoCasos - casos);
  const apta = !regra.nuncaAutomatico && faltamCasos === 0 && taxa !== null && taxa >= regra.limiarSemEdicao;
  return { casos, semEdicao, taxaSemEdicao: taxa, apta, faltamCasos };
}

export interface DecisaoEnvio {
  automatico: boolean;
  motivo: string;
}

/**
 * Decide se um item pode sair sem aprovação. Regras, nesta ordem:
 * risco alto ou categoria "nunca automático" sempre vão para humano; a trava
 * global precisa estar liberada; a categoria precisa estar em 'automatico'
 * e continuar apta pelos números.
 */
export function decidirEnvio(args: {
  regra: RegraAutonomia | undefined;
  risco: "baixo" | "medio" | "alto";
  desempenho: DesempenhoCategoria;
  travaGlobalLiberada: boolean;
}): DecisaoEnvio {
  const { regra, risco, desempenho, travaGlobalLiberada } = args;
  if (!regra) return { automatico: false, motivo: "Categoria sem regra cadastrada" };
  if (regra.nuncaAutomatico) return { automatico: false, motivo: "Categoria sempre exige humano" };
  if (risco !== "baixo") return { automatico: false, motivo: `Risco ${risco}` };
  if (!travaGlobalLiberada) return { automatico: false, motivo: "Autonomia travada até liberação (AGENTES_AUTONOMIA_LIBERADA)" };
  if (regra.modo !== "automatico") return { automatico: false, motivo: "Categoria em modo rascunho" };
  if (!desempenho.apta) {
    return { automatico: false, motivo: `Desempenho abaixo da régua (${desempenho.semEdicao}/${desempenho.casos} sem edição)` };
  }
  return { automatico: true, motivo: "Categoria automática e dentro da régua" };
}

export function travaGlobalLiberada(env: Record<string, string | undefined> = process.env): boolean {
  return env.AGENTES_AUTONOMIA_LIBERADA === "true";
}
