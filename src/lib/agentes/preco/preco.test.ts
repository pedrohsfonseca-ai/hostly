import { describe, expect, it } from "vitest";
import { somarDias } from "@/lib/dominio/datas";
import { mediana, mercadoPorData, percentil, receitaPorPredio, ultimaLeitura, type LinhaColeta, type MercadoDoDia } from "./mercado";
import {
  AMOSTRA_MINIMA,
  REGRA_PADRAO,
  mudaAlgo,
  proporNoite,
  proporTarifas,
  resumirLote,
  validarRegra,
  type EntradaMotor,
  type RegraPreco,
} from "./motor";

const HOJE = "2026-12-20";
const regra: RegraPreco = { ...REGRA_PADRAO, piso: 250, teto: 1200 };

/** Mercado sintético de 10 anúncios numa noite: `ocupados` fechados, os demais a `preco`. */
function mercado(data: string, ocupados: number, preco = 400, total = 10): MercadoDoDia {
  const precos = Array.from({ length: total - ocupados }, () => preco);
  return {
    data,
    ocupacao: ocupados / total,
    amostra: total,
    medianaDisponiveis: precos.length ? preco : null,
    medianaGeral: preco,
    precosDisponiveis: precos,
  };
}

function entrada(parcial: Partial<EntradaMotor> = {}): EntradaMotor {
  return {
    hoje: HOJE,
    regra,
    mercado: new Map(),
    tarifasAtuais: new Map(),
    noitesVendidas: new Set(),
    ...parcial,
  };
}

describe("mercado: estatística básica", () => {
  it("mediana e percentil", () => {
    expect(mediana([])).toBeNull();
    expect(mediana([3, 1, 2])).toBe(2);
    expect(mediana([1, 2, 3, 4])).toBe(2.5);
    expect(percentil(100, [])).toBeNull();
    expect(percentil(50, [100, 200, 300, 400])).toBe(0);
    expect(percentil(500, [100, 200, 300, 400])).toBe(100);
    expect(percentil(250, [100, 200, 300, 400])).toBe(50);
    expect(percentil(200, [100, 200, 300, 400])).toBe(37.5); // empate conta pela metade
  });

  it("usa só a leitura mais recente de cada anúncio por noite", () => {
    const linhas: LinhaColeta[] = [
      { concorrenteId: "a", coletadoEm: "2026-12-18", data: "2027-01-05", disponivel: true, preco: 300 },
      { concorrenteId: "a", coletadoEm: "2026-12-19", data: "2027-01-05", disponivel: false, preco: null },
    ];
    expect(ultimaLeitura(linhas)).toHaveLength(1);
    expect(ultimaLeitura(linhas)[0].disponivel).toBe(false);
  });

  it("ocupação de mercado por data e mediana dos disponíveis", () => {
    const d = "2027-01-05";
    const linhas: LinhaColeta[] = [
      { concorrenteId: "a", coletadoEm: HOJE, data: d, disponivel: false, preco: null },
      { concorrenteId: "b", coletadoEm: HOJE, data: d, disponivel: true, preco: 300 },
      { concorrenteId: "c", coletadoEm: HOJE, data: d, disponivel: true, preco: 500 },
      { concorrenteId: "d", coletadoEm: HOJE, data: d, disponivel: false, preco: null },
      // "a" estava a 450 ontem e fechou: entra na mediana geral
      { concorrenteId: "a", coletadoEm: "2026-12-19", data: d, disponivel: true, preco: 450 },
    ];
    const m = mercadoPorData(linhas).get(d)!;
    expect(m.amostra).toBe(4);
    expect(m.ocupacao).toBe(0.5);
    expect(m.medianaDisponiveis).toBe(400);
    expect(m.medianaGeral).toBe(450);
    expect(m.precosDisponiveis).toEqual([300, 500]);
  });

  it("receita estimada por prédio conta noites que fecharam pelo último preço anunciado", () => {
    const concorrentes = [
      { id: "a", predio: "Edifício Mar" },
      { id: "b", predio: "Edifício Mar" },
      { id: "c", predio: "Solar" },
      { id: "d", predio: null },
    ];
    const linhas: LinhaColeta[] = [
      // a: disponível a 400, depois fechou: vendeu
      { concorrenteId: "a", coletadoEm: "2026-12-18", data: "2027-01-02", disponivel: true, preco: 400 },
      { concorrenteId: "a", coletadoEm: "2026-12-19", data: "2027-01-02", disponivel: false, preco: null },
      // b: sempre fechado, nunca visto disponível (bloqueio ou vendido antes do tracker): não conta
      { concorrenteId: "b", coletadoEm: "2026-12-19", data: "2027-01-02", disponivel: false, preco: null },
      // c: duas noites vendidas
      { concorrenteId: "c", coletadoEm: "2026-12-18", data: "2027-01-02", disponivel: true, preco: 300 },
      { concorrenteId: "c", coletadoEm: "2026-12-18", data: "2027-01-03", disponivel: true, preco: 320 },
      { concorrenteId: "c", coletadoEm: "2026-12-19", data: "2027-01-02", disponivel: false, preco: null },
      { concorrenteId: "c", coletadoEm: "2026-12-19", data: "2027-01-03", disponivel: false, preco: null },
      // d: ainda disponível
      { concorrenteId: "d", coletadoEm: "2026-12-19", data: "2027-01-02", disponivel: true, preco: 200 },
      // fora do período
      { concorrenteId: "a", coletadoEm: "2026-12-18", data: "2027-02-01", disponivel: true, preco: 999 },
      { concorrenteId: "a", coletadoEm: "2026-12-19", data: "2027-02-01", disponivel: false, preco: null },
    ];
    const r = receitaPorPredio(concorrentes, linhas, "2027-01-01", "2027-02-01");
    expect(r[0]).toEqual({ predio: "Solar", anuncios: 1, noitesVendidas: 2, receitaEstimada: 620, diariaMedia: 310 });
    expect(r[1]).toEqual({ predio: "Edifício Mar", anuncios: 2, noitesVendidas: 1, receitaEstimada: 400, diariaMedia: 400 });
    expect(r[2]).toMatchObject({ predio: "Sem prédio", noitesVendidas: 0, receitaEstimada: 0, diariaMedia: null });
  });
});

describe("motor de preço: regra do Pedro", () => {
  it("longe da data: entre 10% e 20% acima da mediana, conforme o mercado já vendeu", () => {
    const d = somarDias(HOJE, 60);
    const frio = proporNoite(d, entrada({ mercado: new Map([[d, mercado(d, 2)]]) }))!;
    const quente = proporNoite(d, entrada({ mercado: new Map([[d, mercado(d, 8)]]) }))!;
    const morno = proporNoite(d, entrada({ mercado: new Map([[d, mercado(d, 5)]]) }))!;
    expect(frio.proposto).toBe(440); // +10%
    expect(quente.proposto).toBe(480); // +20%
    expect(morno.proposto).toBe(460); // +15%
    for (const l of [frio, quente, morno]) {
      expect(l.proposto).toBeGreaterThanOrEqual(440);
      expect(l.proposto).toBeLessThanOrEqual(480);
      expect(l.minimo).toBe(regra.minimoNoites);
      expect(l.motivo).toMatch(/Faltam 60 dias/);
    }
  });

  it("perto da data com mercado cheio: segura ou sobe, nunca baixa", () => {
    const d = somarDias(HOJE, 5);
    const m = new Map([[d, mercado(d, 9)]]);
    const sobe = proporNoite(d, entrada({ mercado: m, tarifasAtuais: new Map([[d, { tarifa: 420, minimoNoites: 2 }]]) }))!;
    expect(sobe.proposto).toBe(480);
    expect(sobe.motivo).toMatch(/sobe/);
    const segura = proporNoite(d, entrada({ mercado: m, tarifasAtuais: new Map([[d, { tarifa: 650, minimoNoites: 2 }]]) }))!;
    expect(segura.proposto).toBe(650);
    expect(segura.motivo).toMatch(/segura/);
  });

  it("perto da data com mercado vazio: desconto cresce conforme a data chega", () => {
    const tarifas = [20, 10, 3, 1].map((dias) => {
      const d = somarDias(HOJE, dias);
      return proporNoite(d, entrada({ mercado: new Map([[d, mercado(d, 2)]]) }))!.proposto;
    });
    for (let i = 1; i < tarifas.length; i++) expect(tarifas[i]).toBeLessThan(tarifas[i - 1]);
  });

  it("o piso nunca é quebrado, nem com desconto máximo no dia", () => {
    for (const dias of [0, 1, 2, 5, 10, 29]) {
      const d = somarDias(HOJE, dias);
      const l = proporNoite(d, entrada({ mercado: new Map([[d, mercado(d, 0, 260)]]) }))!;
      expect(l.proposto).toBeGreaterThanOrEqual(regra.piso);
    }
    const d = somarDias(HOJE, 1);
    const l = proporNoite(d, entrada({ mercado: new Map([[d, mercado(d, 0, 200)]]) }))!;
    expect(l.proposto).toBe(250);
    expect(l.motivo).toMatch(/piso de R\$ 250/);
  });

  it("piso com centavos não é furado pelo arredondamento", () => {
    const d = somarDias(HOJE, 1);
    const l = proporNoite(d, entrada({ regra: { ...regra, piso: 250.4 }, mercado: new Map([[d, mercado(d, 0, 100)]]) }))!;
    expect(l.proposto).toBeGreaterThanOrEqual(250.4);
  });

  it("o teto é sempre respeitado", () => {
    const d = somarDias(HOJE, 60);
    const l = proporNoite(d, entrada({ mercado: new Map([[d, mercado(d, 9, 1500)]]) }))!;
    expect(l.proposto).toBe(1200);
    expect(l.motivo).toMatch(/teto/);
    const perto = somarDias(HOJE, 3);
    const segura = proporNoite(perto, entrada({ mercado: new Map([[perto, mercado(perto, 9)]]), tarifasAtuais: new Map([[perto, { tarifa: 1500, minimoNoites: 2 }]]) }))!;
    expect(segura.proposto).toBe(1200);
  });

  it("propriedade: para qualquer mercado e distância, proposta fica entre piso e teto", () => {
    let semente = 42;
    const aleatorio = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 500; i++) {
      const piso = 100 + Math.floor(aleatorio() * 400);
      const teto = piso + Math.floor(aleatorio() * 1500);
      const r = { ...regra, piso, teto };
      const dias = Math.floor(aleatorio() * 90);
      const d = somarDias(HOJE, dias);
      const m = mercado(d, Math.floor(aleatorio() * 11), 50 + Math.floor(aleatorio() * 3000));
      const atual = aleatorio() < 0.5 ? null : { tarifa: 50 + Math.floor(aleatorio() * 3000), minimoNoites: 2 };
      const l = proporNoite(d, entrada({ regra: r, mercado: new Map([[d, m]]), tarifasAtuais: atual ? new Map([[d, atual]]) : new Map() }));
      expect(l).not.toBeNull();
      expect(l!.proposto).toBeGreaterThanOrEqual(piso);
      expect(l!.proposto).toBeLessThanOrEqual(teto);
    }
  });

  it("estadia mínima cai só perto da data com mercado vazio", () => {
    const perto = somarDias(HOJE, 4);
    const vazio = proporNoite(perto, entrada({ mercado: new Map([[perto, mercado(perto, 1)]]) }))!;
    expect(vazio.minimo).toBe(regra.minimoNoitesPerto);
    const cheio = proporNoite(perto, entrada({ mercado: new Map([[perto, mercado(perto, 9)]]) }))!;
    expect(cheio.minimo).toBe(regra.minimoNoites);
    const medio = somarDias(HOJE, 15);
    expect(proporNoite(medio, entrada({ mercado: new Map([[medio, mercado(medio, 1)]]) }))!.minimo).toBe(regra.minimoNoites);
  });

  it("amostra pequena: não dá desconto perto da data", () => {
    const d = somarDias(HOJE, 2);
    const m = mercado(d, 0, 400, AMOSTRA_MINIMA - 1);
    const l = proporNoite(d, entrada({ mercado: new Map([[d, m]]) }))!;
    expect(l.proposto).toBe(440);
    expect(l.motivo).toMatch(/poucos dados/);
  });

  it("noites já vendidas e datas passadas ficam de fora", () => {
    const d = somarDias(HOJE, 10);
    expect(proporNoite(d, entrada({ mercado: new Map([[d, mercado(d, 5)]]), noitesVendidas: new Set([d]) }))).toBeNull();
    const ontem = somarDias(HOJE, -1);
    expect(proporNoite(ontem, entrada({ mercado: new Map([[ontem, mercado(ontem, 5)]]) }))).toBeNull();
  });

  it("sem dado de mercado usa a tarifa base; sem nada, não propõe", () => {
    const d = somarDias(HOJE, 40);
    expect(proporNoite(d, entrada())).toBeNull();
    const l = proporNoite(d, entrada({ regra: { ...regra, tarifaBase: 500 } }))!;
    expect(l.proposto).toBe(550);
    expect(l.percentil).toBeNull();
  });

  it("cada linha traz motivo de uma frase, sem travessão", () => {
    const linhas = proporTarifas(
      entrada({
        mercado: new Map(
          Array.from({ length: 90 }, (_, i) => {
            const d = somarDias(HOJE, i);
            return [d, mercado(d, i % 11)] as const;
          }),
        ),
      }),
    );
    expect(linhas).toHaveLength(90);
    for (const l of linhas) {
      expect(l.motivo.length).toBeGreaterThan(10);
      expect(l.motivo).not.toMatch(/[\u2014\u2013]/);
    }
  });

  it("horizonte de 90 dias e só leva mudanças relevantes", () => {
    const m = new Map(
      Array.from({ length: 120 }, (_, i) => {
        const d = somarDias(HOJE, i);
        return [d, mercado(d, 5)] as const;
      }),
    );
    const todas = proporTarifas(entrada({ mercado: m }));
    expect(todas).toHaveLength(90);
    expect(todas.at(-1)!.data).toBe(somarDias(HOJE, 89));

    const d = somarDias(HOJE, 60);
    const igual = new Map([[d, { tarifa: 460, minimoNoites: 2 }]]);
    const l = proporNoite(d, entrada({ mercado: m, tarifasAtuais: igual }))!;
    expect(mudaAlgo(l)).toBe(false);
    expect(mudaAlgo({ ...l, minimoAtual: 3 })).toBe(true);
    expect(mudaAlgo({ ...l, atual: 400 })).toBe(true);
  });

  it("recusa regra inválida", () => {
    expect(validarRegra({ ...regra, teto: 100 })).toContain("teto precisa ser maior ou igual ao piso");
    expect(() => proporTarifas(entrada({ regra: { ...regra, piso: 0 } }))).toThrow(/inválida/);
  });

  it("resumo do lote", () => {
    expect(resumirLote([])).toBe("Nenhuma mudança proposta.");
    const base = { diasAteData: 1, minimoAtual: 2, minimo: 2, referencia: 400, ocupacaoMercado: 0.5, percentil: 50, motivo: "x" };
    expect(
      resumirLote([
        { ...base, data: "a", atual: 400, proposto: 450 },
        { ...base, data: "b", atual: 400, proposto: 350 },
        { ...base, data: "c", atual: null, proposto: 350 },
      ]),
    ).toBe("3 noites, 1 sobem, 1 descem, 1 sem tarifa registrada.");
  });
});
