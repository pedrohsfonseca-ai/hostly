/* ─────────────────────────────────────────────────────────────
   Dados de demonstração — SÓ em desenvolvimento.

   Porquê: `repasses_mensais` não é uma tabela consultada, é derivada
   de reservas + despesas (ver computeRepassesMensais em queries.ts).
   Sem histórico de reservas, todo o painel financeiro renderiza R$ 0 e
   é impossível avaliar alinhamento de coluna, escala de número,
   densidade de tabela ou gráfico.

   Estes registos são gerados em memória sobre os imóveis REAIS do
   Supabase (os ids e os proprietários são os verdadeiros), por isso a
   relação imóvel → proprietário → taxa de gestão continua correcta.
   Nada é escrito na base de dados.

   Ligar com NEXT_PUBLIC_DEMO_DATA=1 no .env.local.
   Em produção o flag é ignorado (ver isDemoMode).
   ───────────────────────────────────────────────────────────── */

export function isDemoMode() {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_DEMO_DATA === "1"
  );
}

/** PRNG determinístico — mesmo input, mesmos números em cada render. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const HOSPEDES = [
  "Bruno Almeida", "Letícia Moura", "Thiago Barros", "Isabela Farias",
  "Rafael Cunha", "Amanda Torres", "Diego Nascimento", "Priscila Lopes",
  "Marcos Oliveira", "Fernanda Rocha", "Henrique Dias", "Juliana Santos",
  "Camila Ribeiro", "André Peixoto", "Larissa Gomes", "Vitor Andrade",
];

const PLATAFORMAS = ["Airbnb", "Airbnb", "Airbnb", "Booking", "Booking", "Direto"];

/** Últimos `n` meses em YYYY-MM, terminando no mês corrente. */
function ultimosMeses(n: number, hoje = new Date()): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}

const pad = (n: number) => String(n).padStart(2, "0");

type MinImovel = { id: string; nome: string; diaria?: number | null };

/**
 * Gera 8 meses de reservas por imóvel, com sazonalidade (dezembro/janeiro
 * mais cheios) e uma diária que oscila — para o gráfico ter forma real e
 * as variações mês a mês não serem todas iguais.
 */
export function makeDemoReservas(imoveis: MinImovel[], hoje = new Date()) {
  const meses = ultimosMeses(8, hoje);
  const rows: {
    id: string; imovelId: string; imovel: string; hospede: string;
    checkin: string; checkout: string; valor: number; plataforma: string;
    status: string; pagamento: string; avaliacao: number | null; tipo: string;
  }[] = [];

  imoveis.forEach((im, idx) => {
    const rand = rng(im.id.split("").reduce((a, c) => a + c.charCodeAt(0), idx * 97));
    const base = im.diaria && im.diaria > 0 ? im.diaria : 240 + Math.floor(rand() * 180);

    meses.forEach((mes, mi) => {
      const [yr, mo] = mes.split("-").map(Number);
      const diasNoMes = new Date(yr, mo, 0).getDate();
      // alta: dez, jan, fev, jul
      const alta = [12, 1, 2, 7].includes(mo);
      const nReservas = Math.max(1, Math.round((alta ? 6 : 4) + rand() * 2 - 1));

      let dia = 1 + Math.floor(rand() * 3);
      for (let k = 0; k < nReservas && dia < diasNoMes - 1; k++) {
        const noites = 2 + Math.floor(rand() * 5);
        const fim = Math.min(dia + noites, diasNoMes);
        const noitesReais = fim - dia;
        if (noitesReais < 1) break;

        const fator = (alta ? 1.18 : 0.94) + rand() * 0.16;
        const valor = Math.round(base * fator * noitesReais);
        const isPassado = mi < meses.length - 1;

        rows.push({
          id: `demo-r-${im.id}-${mes}-${k}`,
          imovelId: im.id,
          imovel: im.nome,
          hospede: HOSPEDES[Math.floor(rand() * HOSPEDES.length)],
          checkin: `${yr}-${pad(mo)}-${pad(dia)}`,
          checkout: `${yr}-${pad(mo)}-${pad(fim)}`,
          valor,
          plataforma: PLATAFORMAS[Math.floor(rand() * PLATAFORMAS.length)],
          status: isPassado ? "concluida" : "confirmada",
          pagamento: isPassado ? "recebido" : rand() > 0.2 ? "recebido" : "pendente",
          avaliacao: isPassado ? Math.round((4.2 + rand() * 0.8) * 10) / 10 : null,
          tipo: "reserva",
        });

        dia = fim + 1 + Math.floor(rand() * 3);
      }
    });
  });

  return rows;
}

/** Limpeza por reserva + condomínio/internet fixos + manutenção esporádica. */
export function makeDemoDespesas(
  imoveis: MinImovel[],
  reservas: { imovelId: string; checkin: string }[],
  hoje = new Date()
) {
  const meses = ultimosMeses(8, hoje);
  const rows: {
    id: string; imovelId: string; imovel: string;
    categoria: string; descricao: string; valor: number; data: string;
  }[] = [];

  imoveis.forEach((im, idx) => {
    const rand = rng(im.id.split("").reduce((a, c) => a + c.charCodeAt(0), idx * 31 + 7));

    meses.forEach((mes) => {
      const [yr, mo] = mes.split("-").map(Number);
      const nRes = reservas.filter(
        (r) => r.imovelId === im.id && r.checkin.startsWith(mes)
      ).length;

      if (nRes > 0) {
        rows.push({
          id: `demo-d-limp-${im.id}-${mes}`,
          imovelId: im.id, imovel: im.nome,
          categoria: "limpeza",
          descricao: `Limpeza — ${nRes} check-out${nRes > 1 ? "s" : ""}`,
          valor: nRes * (110 + Math.floor(rand() * 40)),
          data: `${yr}-${pad(mo)}-28`,
        });
      }

      rows.push({
        id: `demo-d-cond-${im.id}-${mes}`,
        imovelId: im.id, imovel: im.nome,
        categoria: "condominio", descricao: "Condomínio",
        valor: 420 + Math.floor(rand() * 160),
        data: `${yr}-${pad(mo)}-05`,
      });
      rows.push({
        id: `demo-d-net-${im.id}-${mes}`,
        imovelId: im.id, imovel: im.nome,
        categoria: "internet", descricao: "Internet",
        valor: 99,
        data: `${yr}-${pad(mo)}-10`,
      });

      // manutenção em ~1 mês a cada 3
      if (rand() > 0.68) {
        rows.push({
          id: `demo-d-man-${im.id}-${mes}`,
          imovelId: im.id, imovel: im.nome,
          categoria: "manutencao",
          descricao: ["Reparo hidráulico", "Ar-condicionado", "Pintura de retoque", "Troca de fechadura"][
            Math.floor(rand() * 4)
          ],
          valor: 180 + Math.floor(rand() * 620),
          data: `${yr}-${pad(mo)}-${pad(12 + Math.floor(rand() * 14))}`,
        });
      }
    });
  });

  return rows;
}
