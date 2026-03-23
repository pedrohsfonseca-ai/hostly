/* ─────────────────────────────────────────────────────────
   HOSTLY — Mock Data
   ───────────────────────────────────────────────────────── */

/* ── Imóveis base ──────────────────────────────────────── */
export const imoveis = [
  {
    id: "1",
    nome: "Studio Manaíra 101",
    cidade: "João Pessoa",
    bairro: "Manaíra",
    proprietario: "Carlos Mendes",
    status: "ocupado",
    plataforma: "Airbnb",
    diaria: 180,
    avaliacao: 4.87,
    totalReservas: 62,
    foto: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=600&h=280&fit=crop&auto=format",
  },
  {
    id: "2",
    nome: "Studio Manaíra 204",
    cidade: "João Pessoa",
    bairro: "Manaíra",
    proprietario: "Ana Lima",
    status: "disponível",
    plataforma: "Airbnb",
    diaria: 160,
    avaliacao: 4.74,
    totalReservas: 48,
    foto: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=600&h=280&fit=crop&auto=format",
  },
  {
    id: "3",
    nome: "Studio Tambaú 302",
    cidade: "João Pessoa",
    bairro: "Tambaú",
    proprietario: "Roberto Silva",
    status: "limpeza",
    plataforma: "Booking",
    diaria: 200,
    avaliacao: 4.92,
    totalReservas: 71,
    foto: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=600&h=280&fit=crop&auto=format",
  },
  {
    id: "4",
    nome: "Studio Boa Viagem 501",
    cidade: "Recife",
    bairro: "Boa Viagem",
    proprietario: "Mariana Costa",
    status: "ocupado",
    plataforma: "Airbnb",
    diaria: 220,
    avaliacao: 4.81,
    totalReservas: 55,
    foto: "https://images.unsplash.com/photo-1484154218962-a197022b5858?w=600&h=280&fit=crop&auto=format",
  },
  {
    id: "5",
    nome: "Studio Boa Viagem 802",
    cidade: "Recife",
    bairro: "Boa Viagem",
    proprietario: "Carlos Mendes",
    status: "manutenção",
    plataforma: "Airbnb",
    diaria: 195,
    avaliacao: 4.69,
    totalReservas: 41,
    foto: "https://images.unsplash.com/photo-1615874959474-d609969a20ed?w=600&h=280&fit=crop&auto=format",
  },
];

/* ── Métricas por imóvel (mês atual) ───────────────────── */
export const imoveisMetricas: Record<
  string,
  {
    adr: number;
    occupancy: number;
    revpar: number;
    receitaBruta: number;
    receitaLiquida: number;
    reservasMes: number;
    leadTime: number; // dias de antecedência média
    tendencia: "up" | "down" | "neutral";
    sparkRevenue: { v: number }[];
    sparkOccupancy: { v: number }[];
  }
> = {
  "1": {
    adr: 185,
    occupancy: 78,
    revpar: 144,
    receitaBruta: 4320,
    receitaLiquida: 3110,
    reservasMes: 6,
    leadTime: 12,
    tendencia: "up",
    sparkRevenue: [{ v: 3200 }, { v: 3800 }, { v: 5100 }, { v: 4600 }, { v: 4000 }, { v: 4320 }],
    sparkOccupancy: [{ v: 68 }, { v: 72 }, { v: 88 }, { v: 82 }, { v: 75 }, { v: 78 }],
  },
  "2": {
    adr: 162,
    occupancy: 65,
    revpar: 105,
    receitaBruta: 3150,
    receitaLiquida: 2270,
    reservasMes: 5,
    leadTime: 8,
    tendencia: "neutral",
    sparkRevenue: [{ v: 2900 }, { v: 3400 }, { v: 4200 }, { v: 3600 }, { v: 3100 }, { v: 3150 }],
    sparkOccupancy: [{ v: 60 }, { v: 68 }, { v: 75 }, { v: 70 }, { v: 62 }, { v: 65 }],
  },
  "3": {
    adr: 208,
    occupancy: 84,
    revpar: 175,
    receitaBruta: 5460,
    receitaLiquida: 3930,
    reservasMes: 7,
    leadTime: 18,
    tendencia: "up",
    sparkRevenue: [{ v: 4100 }, { v: 4800 }, { v: 6500 }, { v: 5900 }, { v: 5200 }, { v: 5460 }],
    sparkOccupancy: [{ v: 75 }, { v: 80 }, { v: 90 }, { v: 88 }, { v: 82 }, { v: 84 }],
  },
  "4": {
    adr: 228,
    occupancy: 72,
    revpar: 164,
    receitaBruta: 4950,
    receitaLiquida: 3560,
    reservasMes: 6,
    leadTime: 14,
    tendencia: "up",
    sparkRevenue: [{ v: 3800 }, { v: 4400 }, { v: 5800 }, { v: 5200 }, { v: 4700 }, { v: 4950 }],
    sparkOccupancy: [{ v: 65 }, { v: 70 }, { v: 80 }, { v: 76 }, { v: 70 }, { v: 72 }],
  },
  "5": {
    adr: 198,
    occupancy: 42,
    revpar: 83,
    receitaBruta: 2520,
    receitaLiquida: 1810,
    reservasMes: 3,
    leadTime: 6,
    tendencia: "down",
    sparkRevenue: [{ v: 3500 }, { v: 3800 }, { v: 4200 }, { v: 3900 }, { v: 3100 }, { v: 2520 }],
    sparkOccupancy: [{ v: 70 }, { v: 74 }, { v: 78 }, { v: 70 }, { v: 55 }, { v: 42 }],
  },
};

/* ── Histórico financeiro — 12 meses do portfólio ──────── */
export const historicoFinanceiro = [
  { mes: "Abr/25", bruto: 16400, liquido: 11900, adr: 172, revpar: 112, occupancy: 65, reservas: 16 },
  { mes: "Mai/25", bruto: 18800, liquido: 13800, adr: 178, revpar: 125, occupancy: 70, reservas: 17 },
  { mes: "Jun/25", bruto: 20400, liquido: 15100, adr: 186, revpar: 140, occupancy: 75, reservas: 18 },
  { mes: "Jul/25", bruto: 22000, liquido: 16200, adr: 192, revpar: 152, occupancy: 79, reservas: 19 },
  { mes: "Ago/25", bruto: 19200, liquido: 14100, adr: 180, revpar: 130, occupancy: 72, reservas: 17 },
  { mes: "Set/25", bruto: 17800, liquido: 12900, adr: 175, revpar: 118, occupancy: 68, reservas: 16 },
  { mes: "Out/25", bruto: 18400, liquido: 13200, adr: 178, revpar: 124, occupancy: 70, reservas: 17 },
  { mes: "Nov/25", bruto: 21600, liquido: 15800, adr: 185, revpar: 137, occupancy: 74, reservas: 19 },
  { mes: "Dez/25", bruto: 29800, liquido: 22100, adr: 218, revpar: 180, occupancy: 82, reservas: 24 },
  { mes: "Jan/26", bruto: 26400, liquido: 19600, adr: 195, revpar: 152, occupancy: 78, reservas: 21 },
  { mes: "Fev/26", bruto: 24100, liquido: 17800, adr: 188, revpar: 146, occupancy: 78, reservas: 20 },
  { mes: "Mar/26", bruto: 22800, liquido: 16900, adr: 192, revpar: 149, occupancy: 78, reservas: 18 },
];

/* ── Receita por imóvel (últimos 6 meses) ──────────────── */
export const receitaPorImovel = [
  {
    nome: "Tambaú 302",
    dados: [
      { mes: "Out", v: 4100 }, { mes: "Nov", v: 4800 }, { mes: "Dez", v: 6500 },
      { mes: "Jan", v: 5900 }, { mes: "Fev", v: 5200 }, { mes: "Mar", v: 5460 },
    ],
  },
  {
    nome: "BV 501",
    dados: [
      { mes: "Out", v: 3800 }, { mes: "Nov", v: 4400 }, { mes: "Dez", v: 5800 },
      { mes: "Jan", v: 5200 }, { mes: "Fev", v: 4700 }, { mes: "Mar", v: 4950 },
    ],
  },
  {
    nome: "Manaíra 101",
    dados: [
      { mes: "Out", v: 3200 }, { mes: "Nov", v: 3800 }, { mes: "Dez", v: 5100 },
      { mes: "Jan", v: 4600 }, { mes: "Fev", v: 4000 }, { mes: "Mar", v: 4320 },
    ],
  },
  {
    nome: "Manaíra 204",
    dados: [
      { mes: "Out", v: 2900 }, { mes: "Nov", v: 3400 }, { mes: "Dez", v: 4200 },
      { mes: "Jan", v: 3600 }, { mes: "Fev", v: 3100 }, { mes: "Mar", v: 3150 },
    ],
  },
  {
    nome: "BV 802",
    dados: [
      { mes: "Out", v: 3500 }, { mes: "Nov", v: 3800 }, { mes: "Dez", v: 4200 },
      { mes: "Jan", v: 3900 }, { mes: "Fev", v: 3100 }, { mes: "Mar", v: 2520 },
    ],
  },
];

/* ── Receita breakdown por imóvel (mês atual) ──────────── */
export const breakdownImoveis = [
  { nome: "Tambaú 302",    bruto: 5460, liquido: 3930, occupancy: 84 },
  { nome: "BV 501",        bruto: 4950, liquido: 3560, occupancy: 72 },
  { nome: "Manaíra 101",   bruto: 4320, liquido: 3110, occupancy: 78 },
  { nome: "Manaíra 204",   bruto: 3150, liquido: 2270, occupancy: 65 },
  { nome: "BV 802",        bruto: 2520, liquido: 1810, occupancy: 42 },
];

/* ── Faturamento mensal (dashboard) ────────────────────── */
export const faturamentoMensal = historicoFinanceiro.slice(-6).map((d) => ({
  mes: d.mes.split("/")[0],
  bruto: d.bruto,
  liquido: d.liquido,
}));

/* ── Despesas operacionais ─────────────────────────────── */
export type DespesaCategoria =
  | "limpeza"
  | "manutencao"
  | "taxa_plataforma"
  | "condominio"
  | "internet"
  | "outros";

export interface Despesa {
  id: string;
  imovelId: string;
  imovel: string;
  categoria: DespesaCategoria;
  descricao: string;
  valor: number;
  data: string; // YYYY-MM-DD
}

export const despesaCategoriaLabels: Record<DespesaCategoria, string> = {
  limpeza:         "Limpeza",
  manutencao:      "Manutenção",
  taxa_plataforma: "Taxa Plataforma",
  condominio:      "Condomínio",
  internet:        "Internet/TV",
  outros:          "Outros",
};

export const despesas: Despesa[] = [
  // ── Janeiro 2026 ───────────────────────────────────────
  { id: "e01", imovelId: "1", imovel: "Studio Manaíra 101",    categoria: "taxa_plataforma", descricao: "Taxa Airbnb – Jan/26",             valor: 780,  data: "2026-01-03" },
  { id: "e02", imovelId: "1", imovel: "Studio Manaíra 101",    categoria: "condominio",      descricao: "Condomínio – Jan/26",              valor: 450,  data: "2026-01-05" },
  { id: "e03", imovelId: "1", imovel: "Studio Manaíra 101",    categoria: "internet",        descricao: "Internet/TV – Jan/26",             valor: 120,  data: "2026-01-05" },
  { id: "e04", imovelId: "1", imovel: "Studio Manaíra 101",    categoria: "limpeza",         descricao: "Limpeza pós checkout (3×)",        valor: 360,  data: "2026-01-28" },
  { id: "e05", imovelId: "2", imovel: "Studio Manaíra 204",    categoria: "taxa_plataforma", descricao: "Taxa Airbnb – Jan/26",             valor: 620,  data: "2026-01-03" },
  { id: "e06", imovelId: "2", imovel: "Studio Manaíra 204",    categoria: "condominio",      descricao: "Condomínio – Jan/26",              valor: 380,  data: "2026-01-05" },
  { id: "e07", imovelId: "2", imovel: "Studio Manaíra 204",    categoria: "internet",        descricao: "Internet/TV – Jan/26",             valor: 120,  data: "2026-01-05" },
  { id: "e08", imovelId: "2", imovel: "Studio Manaíra 204",    categoria: "limpeza",         descricao: "Limpeza pós checkout (2×)",        valor: 240,  data: "2026-01-25" },
  { id: "e09", imovelId: "3", imovel: "Studio Tambaú 302",     categoria: "taxa_plataforma", descricao: "Taxa Booking – Jan/26",            valor: 985,  data: "2026-01-03" },
  { id: "e10", imovelId: "3", imovel: "Studio Tambaú 302",     categoria: "condominio",      descricao: "Condomínio – Jan/26",              valor: 500,  data: "2026-01-05" },
  { id: "e11", imovelId: "3", imovel: "Studio Tambaú 302",     categoria: "internet",        descricao: "Internet/TV – Jan/26",             valor: 150,  data: "2026-01-05" },
  { id: "e12", imovelId: "3", imovel: "Studio Tambaú 302",     categoria: "limpeza",         descricao: "Limpeza pós checkout (4×)",        valor: 560,  data: "2026-01-29" },
  { id: "e13", imovelId: "4", imovel: "Studio Boa Viagem 501", categoria: "taxa_plataforma", descricao: "Taxa Airbnb – Jan/26",             valor: 940,  data: "2026-01-03" },
  { id: "e14", imovelId: "4", imovel: "Studio Boa Viagem 501", categoria: "condominio",      descricao: "Condomínio – Jan/26",              valor: 580,  data: "2026-01-05" },
  { id: "e15", imovelId: "4", imovel: "Studio Boa Viagem 501", categoria: "internet",        descricao: "Internet/TV – Jan/26",             valor: 150,  data: "2026-01-05" },
  { id: "e16", imovelId: "4", imovel: "Studio Boa Viagem 501", categoria: "limpeza",         descricao: "Limpeza pós checkout (3×)",        valor: 390,  data: "2026-01-27" },
  { id: "e17", imovelId: "5", imovel: "Studio Boa Viagem 802", categoria: "taxa_plataforma", descricao: "Taxa Airbnb – Jan/26",             valor: 540,  data: "2026-01-03" },
  { id: "e18", imovelId: "5", imovel: "Studio Boa Viagem 802", categoria: "condominio",      descricao: "Condomínio – Jan/26",              valor: 520,  data: "2026-01-05" },
  { id: "e19", imovelId: "5", imovel: "Studio Boa Viagem 802", categoria: "internet",        descricao: "Internet/TV – Jan/26",             valor: 150,  data: "2026-01-05" },
  { id: "e20", imovelId: "5", imovel: "Studio Boa Viagem 802", categoria: "limpeza",         descricao: "Limpeza pós checkout (2×)",        valor: 280,  data: "2026-01-24" },
  // ── Fevereiro 2026 ─────────────────────────────────────
  { id: "e21", imovelId: "1", imovel: "Studio Manaíra 101",    categoria: "taxa_plataforma", descricao: "Taxa Airbnb – Fev/26",             valor: 750,  data: "2026-02-03" },
  { id: "e22", imovelId: "1", imovel: "Studio Manaíra 101",    categoria: "condominio",      descricao: "Condomínio – Fev/26",              valor: 450,  data: "2026-02-05" },
  { id: "e23", imovelId: "1", imovel: "Studio Manaíra 101",    categoria: "internet",        descricao: "Internet/TV – Fev/26",             valor: 120,  data: "2026-02-05" },
  { id: "e24", imovelId: "1", imovel: "Studio Manaíra 101",    categoria: "limpeza",         descricao: "Limpeza pós checkout (3×)",        valor: 360,  data: "2026-02-26" },
  { id: "e25", imovelId: "2", imovel: "Studio Manaíra 204",    categoria: "taxa_plataforma", descricao: "Taxa Airbnb – Fev/26",             valor: 590,  data: "2026-02-03" },
  { id: "e26", imovelId: "2", imovel: "Studio Manaíra 204",    categoria: "condominio",      descricao: "Condomínio – Fev/26",              valor: 380,  data: "2026-02-05" },
  { id: "e27", imovelId: "2", imovel: "Studio Manaíra 204",    categoria: "limpeza",         descricao: "Limpeza pós checkout (2×)",        valor: 240,  data: "2026-02-24" },
  { id: "e28", imovelId: "3", imovel: "Studio Tambaú 302",     categoria: "taxa_plataforma", descricao: "Taxa Booking – Fev/26",            valor: 945,  data: "2026-02-03" },
  { id: "e29", imovelId: "3", imovel: "Studio Tambaú 302",     categoria: "condominio",      descricao: "Condomínio – Fev/26",              valor: 500,  data: "2026-02-05" },
  { id: "e30", imovelId: "3", imovel: "Studio Tambaú 302",     categoria: "manutencao",      descricao: "Troca de fechadura eletrônica",    valor: 480,  data: "2026-02-12" },
  { id: "e31", imovelId: "3", imovel: "Studio Tambaú 302",     categoria: "limpeza",         descricao: "Limpeza pós checkout (3×)",        valor: 420,  data: "2026-02-27" },
  { id: "e32", imovelId: "4", imovel: "Studio Boa Viagem 501", categoria: "taxa_plataforma", descricao: "Taxa Airbnb – Fev/26",             valor: 900,  data: "2026-02-03" },
  { id: "e33", imovelId: "4", imovel: "Studio Boa Viagem 501", categoria: "condominio",      descricao: "Condomínio – Fev/26",              valor: 580,  data: "2026-02-05" },
  { id: "e34", imovelId: "4", imovel: "Studio Boa Viagem 501", categoria: "limpeza",         descricao: "Limpeza pós checkout (3×)",        valor: 390,  data: "2026-02-25" },
  { id: "e35", imovelId: "5", imovel: "Studio Boa Viagem 802", categoria: "taxa_plataforma", descricao: "Taxa Airbnb – Fev/26",             valor: 510,  data: "2026-02-03" },
  { id: "e36", imovelId: "5", imovel: "Studio Boa Viagem 802", categoria: "condominio",      descricao: "Condomínio – Fev/26",              valor: 520,  data: "2026-02-05" },
  { id: "e37", imovelId: "5", imovel: "Studio Boa Viagem 802", categoria: "limpeza",         descricao: "Limpeza pós checkout (2×)",        valor: 280,  data: "2026-02-22" },
  // ── Março 2026 ─────────────────────────────────────────
  { id: "e38", imovelId: "1", imovel: "Studio Manaíra 101",    categoria: "taxa_plataforma", descricao: "Taxa Airbnb – Mar/26",             valor: 648,  data: "2026-03-03" },
  { id: "e39", imovelId: "1", imovel: "Studio Manaíra 101",    categoria: "condominio",      descricao: "Condomínio – Mar/26",              valor: 450,  data: "2026-03-05" },
  { id: "e40", imovelId: "1", imovel: "Studio Manaíra 101",    categoria: "internet",        descricao: "Internet/TV – Mar/26",             valor: 120,  data: "2026-03-05" },
  { id: "e41", imovelId: "1", imovel: "Studio Manaíra 101",    categoria: "limpeza",         descricao: "Limpeza pós checkout Bruno",       valor: 120,  data: "2026-03-06" },
  { id: "e42", imovelId: "1", imovel: "Studio Manaíra 101",    categoria: "limpeza",         descricao: "Limpeza pós checkout Amanda",      valor: 120,  data: "2026-03-17" },
  { id: "e43", imovelId: "2", imovel: "Studio Manaíra 204",    categoria: "taxa_plataforma", descricao: "Taxa Airbnb – Mar/26",             valor: 472,  data: "2026-03-03" },
  { id: "e44", imovelId: "2", imovel: "Studio Manaíra 204",    categoria: "condominio",      descricao: "Condomínio – Mar/26",              valor: 380,  data: "2026-03-05" },
  { id: "e45", imovelId: "2", imovel: "Studio Manaíra 204",    categoria: "internet",        descricao: "Internet/TV – Mar/26",             valor: 120,  data: "2026-03-05" },
  { id: "e46", imovelId: "2", imovel: "Studio Manaíra 204",    categoria: "limpeza",         descricao: "Limpeza pós checkout Isabela",     valor: 120,  data: "2026-03-12" },
  { id: "e47", imovelId: "3", imovel: "Studio Tambaú 302",     categoria: "taxa_plataforma", descricao: "Taxa Booking – Mar/26",            valor: 819,  data: "2026-03-03" },
  { id: "e48", imovelId: "3", imovel: "Studio Tambaú 302",     categoria: "condominio",      descricao: "Condomínio – Mar/26",              valor: 500,  data: "2026-03-05" },
  { id: "e49", imovelId: "3", imovel: "Studio Tambaú 302",     categoria: "internet",        descricao: "Internet/TV – Mar/26",             valor: 150,  data: "2026-03-05" },
  { id: "e50", imovelId: "3", imovel: "Studio Tambaú 302",     categoria: "limpeza",         descricao: "Limpeza pós checkout Letícia",     valor: 140,  data: "2026-03-09" },
  { id: "e51", imovelId: "3", imovel: "Studio Tambaú 302",     categoria: "limpeza",         descricao: "Limpeza pós checkout Diego",       valor: 140,  data: "2026-03-19" },
  { id: "e52", imovelId: "4", imovel: "Studio Boa Viagem 501", categoria: "taxa_plataforma", descricao: "Taxa Airbnb – Mar/26",             valor: 742,  data: "2026-03-03" },
  { id: "e53", imovelId: "4", imovel: "Studio Boa Viagem 501", categoria: "condominio",      descricao: "Condomínio – Mar/26",              valor: 580,  data: "2026-03-05" },
  { id: "e54", imovelId: "4", imovel: "Studio Boa Viagem 501", categoria: "internet",        descricao: "Internet/TV – Mar/26",             valor: 150,  data: "2026-03-05" },
  { id: "e55", imovelId: "4", imovel: "Studio Boa Viagem 501", categoria: "limpeza",         descricao: "Limpeza pós checkout Thiago",      valor: 130,  data: "2026-03-10" },
  { id: "e56", imovelId: "4", imovel: "Studio Boa Viagem 501", categoria: "limpeza",         descricao: "Limpeza pós checkout Priscila",    valor: 130,  data: "2026-03-18" },
  { id: "e57", imovelId: "5", imovel: "Studio Boa Viagem 802", categoria: "taxa_plataforma", descricao: "Taxa Airbnb – Mar/26",             valor: 378,  data: "2026-03-03" },
  { id: "e58", imovelId: "5", imovel: "Studio Boa Viagem 802", categoria: "condominio",      descricao: "Condomínio – Mar/26",              valor: 520,  data: "2026-03-05" },
  { id: "e59", imovelId: "5", imovel: "Studio Boa Viagem 802", categoria: "internet",        descricao: "Internet/TV – Mar/26",             valor: 150,  data: "2026-03-05" },
  { id: "e60", imovelId: "5", imovel: "Studio Boa Viagem 802", categoria: "manutencao",      descricao: "Reparo ar-condicionado",           valor: 800,  data: "2026-03-08" },
  { id: "e61", imovelId: "5", imovel: "Studio Boa Viagem 802", categoria: "limpeza",         descricao: "Limpeza pós checkout Rafael",      valor: 130,  data: "2026-03-15" },
];

/* ── Reservas completas (lista + calendário) ───────────── */
export interface Reserva {
  id: string;
  imovelId: string;
  imovel: string;
  hospede: string;
  checkin: string;  // YYYY-MM-DD
  checkout: string; // YYYY-MM-DD
  valor: number;
  plataforma: "Airbnb" | "Booking" | "Direto";
  status: "confirmada" | "em andamento" | "pendente" | "cancelada" | "concluída";
  pagamento: "recebido" | "pendente" | "atrasado";
  avaliacao?: number | null; // estrelas pós-estadia (1-5), null = sem avaliação ainda
  tarefasTotal: number;
  tarefasFeitas: number;
}

export const reservas: Reserva[] = [
  // Março — passadas/ativas
  { id: "r0a", imovelId: "1", imovel: "Studio Manaíra 101",    hospede: "Bruno Almeida",    checkin: "2026-03-02", checkout: "2026-03-06", valor: 720,  plataforma: "Airbnb",  status: "concluída",    pagamento: "recebido",  avaliacao: 5.0, tarefasTotal: 6, tarefasFeitas: 6 },
  { id: "r0b", imovelId: "3", imovel: "Studio Tambaú 302",     hospede: "Letícia Moura",    checkin: "2026-03-03", checkout: "2026-03-09", valor: 1200, plataforma: "Booking", status: "concluída",    pagamento: "recebido",  avaliacao: 4.8, tarefasTotal: 6, tarefasFeitas: 6 },
  { id: "r0c", imovelId: "4", imovel: "Studio Boa Viagem 501", hospede: "Thiago Barros",    checkin: "2026-03-05", checkout: "2026-03-10", valor: 1100, plataforma: "Airbnb",  status: "concluída",    pagamento: "recebido",  avaliacao: 4.6, tarefasTotal: 6, tarefasFeitas: 6 },
  { id: "r0d", imovelId: "2", imovel: "Studio Manaíra 204",    hospede: "Isabela Farias",   checkin: "2026-03-08", checkout: "2026-03-12", valor: 640,  plataforma: "Airbnb",  status: "concluída",    pagamento: "recebido",  avaliacao: 5.0, tarefasTotal: 6, tarefasFeitas: 6 },
  { id: "r0e", imovelId: "5", imovel: "Studio Boa Viagem 802", hospede: "Rafael Cunha",     checkin: "2026-03-10", checkout: "2026-03-15", valor: 975,  plataforma: "Airbnb",  status: "concluída",    pagamento: "recebido",  avaliacao: 4.2, tarefasTotal: 6, tarefasFeitas: 6 },
  { id: "r0f", imovelId: "1", imovel: "Studio Manaíra 101",    hospede: "Amanda Torres",    checkin: "2026-03-12", checkout: "2026-03-17", valor: 900,  plataforma: "Airbnb",  status: "concluída",    pagamento: "recebido",  avaliacao: 4.8, tarefasTotal: 6, tarefasFeitas: 6 },
  { id: "r0g", imovelId: "3", imovel: "Studio Tambaú 302",     hospede: "Diego Nascimento",  checkin: "2026-03-14", checkout: "2026-03-19", valor: 1000, plataforma: "Booking", status: "concluída",    pagamento: "recebido",  avaliacao: 4.4, tarefasTotal: 6, tarefasFeitas: 6 },
  { id: "r0h", imovelId: "4", imovel: "Studio Boa Viagem 501", hospede: "Priscila Lopes",   checkin: "2026-03-14", checkout: "2026-03-18", valor: 880,  plataforma: "Airbnb",  status: "concluída",    pagamento: "recebido",  avaliacao: null, tarefasTotal: 6, tarefasFeitas: 6 },
  { id: "r2",  imovelId: "4", imovel: "Studio Boa Viagem 501", hospede: "Marcos Oliveira",  checkin: "2026-03-19", checkout: "2026-03-22", valor: 660,  plataforma: "Airbnb",  status: "em andamento", pagamento: "recebido",  tarefasTotal: 6, tarefasFeitas: 4 },
  { id: "r1",  imovelId: "1", imovel: "Studio Manaíra 101",    hospede: "Fernanda Rocha",   checkin: "2026-03-20", checkout: "2026-03-25", valor: 900,  plataforma: "Airbnb",  status: "em andamento", pagamento: "recebido",  tarefasTotal: 6, tarefasFeitas: 2 },
  { id: "r0i", imovelId: "2", imovel: "Studio Manaíra 204",    hospede: "Henrique Dias",    checkin: "2026-03-20", checkout: "2026-03-23", valor: 480,  plataforma: "Airbnb",  status: "em andamento", pagamento: "pendente",  tarefasTotal: 6, tarefasFeitas: 3 },
  { id: "r3",  imovelId: "3", imovel: "Studio Tambaú 302",     hospede: "Juliana Santos",   checkin: "2026-03-24", checkout: "2026-03-28", valor: 800,  plataforma: "Booking", status: "confirmada",   pagamento: "recebido",  tarefasTotal: 6, tarefasFeitas: 1 },
  { id: "r4",  imovelId: "2", imovel: "Studio Manaíra 204",    hospede: "Paulo Gomes",      checkin: "2026-03-26", checkout: "2026-03-29", valor: 480,  plataforma: "Airbnb",  status: "confirmada",   pagamento: "pendente",  tarefasTotal: 6, tarefasFeitas: 0 },
  { id: "r0j", imovelId: "1", imovel: "Studio Manaíra 101",    hospede: "Natália Viana",    checkin: "2026-03-28", checkout: "2026-04-02", valor: 1080, plataforma: "Airbnb",  status: "confirmada",   pagamento: "atrasado",  tarefasTotal: 6, tarefasFeitas: 0 },
  { id: "r5",  imovelId: "5", imovel: "Studio Boa Viagem 802", hospede: "Carla Freitas",    checkin: "2026-04-01", checkout: "2026-04-05", valor: 780,  plataforma: "Airbnb",  status: "confirmada",   pagamento: "pendente",  tarefasTotal: 6, tarefasFeitas: 0 },
  { id: "r0k", imovelId: "4", imovel: "Studio Boa Viagem 501", hospede: "Vinícius Prado",   checkin: "2026-04-03", checkout: "2026-04-07", valor: 880,  plataforma: "Airbnb",  status: "confirmada",   pagamento: "recebido",  tarefasTotal: 6, tarefasFeitas: 0 },
  { id: "r0l", imovelId: "3", imovel: "Studio Tambaú 302",     hospede: "Camila Rocha",     checkin: "2026-04-05", checkout: "2026-04-10", valor: 1000, plataforma: "Booking", status: "confirmada",   pagamento: "pendente",  tarefasTotal: 6, tarefasFeitas: 0 },
];

// Alias para compatibilidade com dashboard
export const reservasRecentes = reservas.filter(
  (r) => r.status === "em andamento" || r.status === "confirmada"
).slice(0, 5);

/* ── Template padrão de checklist ─────────────────────── */
export type TarefaGatilho =
  | "confirmacao"
  | "1d_antes_checkin"
  | "dia_checkin"
  | "dia_checkout"
  | "1d_antes_checkout";

export type TarefaCategoria = "gestao" | "limpeza" | "manutencao";

export interface TarefaTemplate {
  id: string;
  nome: string;
  gatilho: TarefaGatilho;
  categoria: TarefaCategoria;
  responsavel: string;
  ativo: boolean;
}

export const tarefaTemplates: TarefaTemplate[] = [
  { id: "t1", nome: "Enviar mensagem de boas-vindas",      gatilho: "confirmacao",        categoria: "gestao",     responsavel: "Pedro Fonseca", ativo: true  },
  { id: "t2", nome: "Agendar limpeza pré check-in",        gatilho: "1d_antes_checkin",   categoria: "limpeza",    responsavel: "Maria Silva",   ativo: true  },
  { id: "t3", nome: "Verificar suprimentos do apartamento", gatilho: "1d_antes_checkin",  categoria: "limpeza",    responsavel: "Maria Silva",   ativo: true  },
  { id: "t4", nome: "Liberar senha da porta",               gatilho: "dia_checkin",        categoria: "gestao",     responsavel: "Pedro Fonseca", ativo: true  },
  { id: "t5", nome: "Confirmar chegada com hóspede",        gatilho: "dia_checkin",        categoria: "gestao",     responsavel: "Pedro Fonseca", ativo: true  },
  { id: "t6", nome: "Agendar limpeza pós checkout",         gatilho: "1d_antes_checkout",  categoria: "limpeza",    responsavel: "Maria Silva",   ativo: true  },
  { id: "t7", nome: "Bloquear acesso da porta",             gatilho: "dia_checkout",       categoria: "gestao",     responsavel: "Pedro Fonseca", ativo: true  },
  { id: "t8", nome: "Vistoria pós checkout",                gatilho: "dia_checkout",       categoria: "manutencao", responsavel: "João Técnico",  ativo: false },
];

export const gatilhoLabels: Record<TarefaGatilho, string> = {
  confirmacao:        "Na confirmação",
  "1d_antes_checkin": "1 dia antes do check-in",
  dia_checkin:        "No dia do check-in",
  "1d_antes_checkout":"1 dia antes do checkout",
  dia_checkout:       "No dia do checkout",
};

export const categoriaLabels: Record<TarefaCategoria, string> = {
  gestao:     "Gestão",
  limpeza:    "Limpeza",
  manutencao: "Manutenção",
};

/* ── Tarefas geradas por reserva (próximos 3 dias) ──────── */
export interface Tarefa {
  id: string;
  reservaId?: string;
  imovelId?: string;
  imovel: string;
  hospede?: string;
  nome: string;
  categoria: TarefaCategoria;
  responsavel: string;
  data: string; // YYYY-MM-DD
  status: "pendente" | "feita";
}

// Hoje = 2026-03-22, então próximos 7 dias = 22–28
export const tarefasProximas: Tarefa[] = [
  // Hoje — 22/03
  { id: "ta1", reservaId: "r2", imovelId: "4", imovel: "Studio Boa Viagem 501", hospede: "Marcos Oliveira",  nome: "Bloquear acesso da porta",             categoria: "gestao",     responsavel: "Pedro", data: "2026-03-22", status: "feita"    },
  { id: "ta2", reservaId: "r2", imovelId: "4", imovel: "Studio Boa Viagem 501", hospede: "Marcos Oliveira",  nome: "Agendar limpeza pós checkout",          categoria: "limpeza",    responsavel: "Maria", data: "2026-03-22", status: "pendente" },
  { id: "ta3", reservaId: "r1", imovelId: "1", imovel: "Studio Manaíra 101",    hospede: "Fernanda Rocha",   nome: "Confirmar chegada com hóspede",         categoria: "gestao",     responsavel: "Pedro", data: "2026-03-22", status: "feita"    },

  // Amanhã — 23/03
  { id: "ta4", reservaId: "r1", imovelId: "1", imovel: "Studio Manaíra 101",    hospede: "Fernanda Rocha",   nome: "Verificar suprimentos do apartamento",  categoria: "limpeza",    responsavel: "Maria", data: "2026-03-23", status: "pendente" },
  { id: "ta5", reservaId: "r3", imovelId: "3", imovel: "Studio Tambaú 302",     hospede: "Juliana Santos",   nome: "Agendar limpeza pré check-in",          categoria: "limpeza",    responsavel: "Maria", data: "2026-03-23", status: "pendente" },

  // Depois de amanhã — 24/03
  { id: "ta6", reservaId: "r3", imovelId: "3", imovel: "Studio Tambaú 302",     hospede: "Juliana Santos",   nome: "Liberar senha da porta",                categoria: "gestao",     responsavel: "Pedro", data: "2026-03-24", status: "pendente" },
  { id: "ta7", reservaId: "r3", imovelId: "3", imovel: "Studio Tambaú 302",     hospede: "Juliana Santos",   nome: "Enviar mensagem de boas-vindas",         categoria: "gestao",     responsavel: "Pedro", data: "2026-03-24", status: "pendente" },
  { id: "ta8", reservaId: "r4", imovelId: "2", imovel: "Studio Manaíra 204",    hospede: "Paulo Gomes",      nome: "Agendar limpeza pré check-in",          categoria: "limpeza",    responsavel: "Maria", data: "2026-03-24", status: "pendente" },

  // 25 de março
  { id: "t10", imovelId: "1", imovel: "Studio Manaíra 101",    nome: "Limpeza pós checkout — Fernanda Rocha",    categoria: "limpeza",    responsavel: "Maria", data: "2026-03-25", status: "pendente" },
  { id: "t11", imovelId: "1", imovel: "Studio Manaíra 101",    nome: "Preparar apartamento para próximo hóspede", categoria: "limpeza",   responsavel: "Maria", data: "2026-03-25", status: "pendente" },
  { id: "t12", imovelId: "3", imovel: "Studio Tambaú 302",     nome: "Confirmar chegada de Juliana Santos",       categoria: "gestao",     responsavel: "Pedro", data: "2026-03-25", status: "pendente" },
  // 26 de março
  { id: "t13", imovelId: "3", imovel: "Studio Tambaú 302",     nome: "Check-in Juliana Santos",                  categoria: "gestao",     responsavel: "Pedro", data: "2026-03-26", status: "pendente" },
  { id: "t14", imovelId: "2", imovel: "Studio Manaíra 204",    nome: "Limpeza pós checkout — Henrique Dias",     categoria: "limpeza",    responsavel: "Maria", data: "2026-03-26", status: "pendente" },
  { id: "t15", imovelId: "2", imovel: "Studio Manaíra 204",    nome: "Revisar suprimentos Manaíra 204",          categoria: "manutencao", responsavel: "Maria", data: "2026-03-26", status: "pendente" },
  // 27 de março
  { id: "t16", imovelId: "2", imovel: "Studio Manaíra 204",    nome: "Enviar código de acesso para Paulo Gomes", categoria: "gestao",     responsavel: "Pedro", data: "2026-03-27", status: "pendente" },
  { id: "t17", imovelId: "2", imovel: "Studio Manaíra 204",    nome: "Limpeza pré check-in Paulo Gomes",         categoria: "limpeza",    responsavel: "Maria", data: "2026-03-27", status: "pendente" },
  // 28 de março
  { id: "t18", imovelId: "1", imovel: "Studio Manaíra 101",    nome: "Limpeza pré check-in Natália Viana",       categoria: "limpeza",    responsavel: "Maria", data: "2026-03-28", status: "pendente" },
  { id: "t19", imovelId: "5", imovel: "Studio Boa Viagem 802", nome: "Verificar ar-condicionado Boa Viagem 802", categoria: "manutencao", responsavel: "Pedro", data: "2026-03-28", status: "pendente" },
];

/* ── Manutenções ───────────────────────────────────────── */
export interface Manutencao {
  id: string;
  imovelId: string;
  imovel: string;
  titulo: string;
  descricao: string;
  criticidade: "urgente" | "programada" | "baixa";
  status: "aberta" | "em_andamento" | "concluida";
  responsavel: string;
  dataAbertura: string;
  dataPrevista?: string;
}

export const manutencoes: Manutencao[] = [
  {
    id: "m1", imovelId: "5", imovel: "Boa Viagem 802",
    titulo: "Ar-condicionado com defeito",
    descricao: "Unidade do quarto não resfria — relatado por hóspede em 20/03",
    criticidade: "urgente", status: "aberta",
    responsavel: "Pedro", dataAbertura: "2026-03-20", dataPrevista: "2026-03-23",
  },
  {
    id: "m2", imovelId: "3", imovel: "Tambaú 302",
    titulo: "Troca de chuveiro (banheiro principal)",
    descricao: "Chuveiro com resistência queimada — sem água quente",
    criticidade: "programada", status: "em_andamento",
    responsavel: "Pedro", dataAbertura: "2026-03-18", dataPrevista: "2026-03-25",
  },
  {
    id: "m3", imovelId: "1", imovel: "Manaíra 101",
    titulo: "Vistoria semestral do apartamento",
    descricao: "Checklist de vistoria periódica — pintura, elétrica, hidráulica",
    criticidade: "baixa", status: "aberta",
    responsavel: "Pedro", dataAbertura: "2026-03-15", dataPrevista: "2026-04-01",
  },
  {
    id: "m4", imovelId: "2", imovel: "Manaíra 204",
    titulo: "Reparo na fechadura eletrônica",
    descricao: "Fechadura com falha intermitente — troca de bateria e calibração",
    criticidade: "programada", status: "aberta",
    responsavel: "Pedro", dataAbertura: "2026-03-21", dataPrevista: "2026-03-24",
  },
];

/* ── Dados do proprietário (painel owner) ──────────────── */
export const proprietarioData = {
  nome: "Carlos Mendes",
  imoveis: ["Studio Manaíra 101", "Studio Boa Viagem 802"],
  faturamentoMensal: [
    { mes: "Out", bruto: 7200, liquido: 5184 },
    { mes: "Nov", bruto: 8640, liquido: 6220 },
    { mes: "Dez", bruto: 12400, liquido: 8928 },
    { mes: "Jan", bruto: 10800, liquido: 7776 },
    { mes: "Fev", bruto: 9600, liquido: 6912 },
    { mes: "Mar", bruto: 9120, liquido: 6566 },
  ],
  metricas: {
    faturamentoBrutoMes: 9120,
    faturamentoLiquidoMes: 6566,
    rentabilidade: 8.4,
    vacancia: 18,
    taxaAirbnb: 1094,
    limpeza: 730,
    manutencao: 182,
    condominio: 548,
    forecastMes: 11200,
  },
  dre: [
    { item: "Receita Bruta", valor: 9120, tipo: "receita" },
    { item: "(-) Taxa Airbnb (12%)", valor: -1094, tipo: "despesa" },
    { item: "(-) Limpeza", valor: -730, tipo: "despesa" },
    { item: "(-) Manutenção", valor: -182, tipo: "despesa" },
    { item: "(-) Condomínio", valor: -548, tipo: "despesa" },
    { item: "(=) Receita Líquida", valor: 6566, tipo: "resultado" },
    { item: "(-) Comissão Gestora (15%)", valor: -985, tipo: "despesa" },
    { item: "(=) Repasse ao Proprietário", valor: 5581, tipo: "repasse" },
  ],
};

/* ── Proprietários ─────────────────────────────────────── */
export interface Proprietario {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  imoveisIds: string[];
  imoveis: string[];
  receitaBrutaMes: number;
  repasseMes: number;
  statusRepasse: "pago" | "pendente" | "atrasado";
  dataRepasse: string;
  rentabilidadeMedia: number;
  historicoRepasse: { mes: string; valor: number; status: "pago" | "pendente" }[];
  dre: { item: string; valor: number; tipo: string }[];
}

export const proprietarios: Proprietario[] = [
  {
    id: "p1",
    nome: "Carlos Mendes",
    email: "carlos.mendes@email.com",
    telefone: "(83) 99123-4567",
    imoveisIds: ["1", "5"],
    imoveis: ["Studio Manaíra 101", "Studio Boa Viagem 802"],
    receitaBrutaMes: 6840,
    repasseMes: 5581,
    statusRepasse: "pendente",
    dataRepasse: "2026-03-30",
    rentabilidadeMedia: 8.4,
    historicoRepasse: [
      { mes: "Out/25", valor: 4210, status: "pago" },
      { mes: "Nov/25", valor: 5030, status: "pago" },
      { mes: "Dez/25", valor: 7200, status: "pago" },
      { mes: "Jan/26", valor: 6480, status: "pago" },
      { mes: "Fev/26", valor: 5760, status: "pago" },
      { mes: "Mar/26", valor: 5581, status: "pendente" },
    ],
    dre: [
      { item: "Receita Bruta", valor: 6840, tipo: "receita" },
      { item: "(-) Taxa Airbnb (12%)", valor: -820, tipo: "despesa" },
      { item: "(-) Limpeza", valor: -548, tipo: "despesa" },
      { item: "(-) Manutenção", valor: -136, tipo: "despesa" },
      { item: "(-) Condomínio", valor: -410, tipo: "despesa" },
      { item: "(=) Receita Líquida", valor: 4926, tipo: "resultado" },
      { item: "(-) Comissão Gestora (15%)", valor: -739, tipo: "despesa" },
      { item: "(=) Repasse ao Proprietário", valor: 5581, tipo: "repasse" },
    ],
  },
  {
    id: "p2",
    nome: "Ana Lima",
    email: "ana.lima@email.com",
    telefone: "(83) 98765-4321",
    imoveisIds: ["2"],
    imoveis: ["Studio Manaíra 204"],
    receitaBrutaMes: 3150,
    repasseMes: 1890,
    statusRepasse: "pago",
    dataRepasse: "2026-03-05",
    rentabilidadeMedia: 7.1,
    historicoRepasse: [
      { mes: "Out/25", valor: 1740, status: "pago" },
      { mes: "Nov/25", valor: 2040, status: "pago" },
      { mes: "Dez/25", valor: 2520, status: "pago" },
      { mes: "Jan/26", valor: 2160, status: "pago" },
      { mes: "Fev/26", valor: 1860, status: "pago" },
      { mes: "Mar/26", valor: 1890, status: "pago" },
    ],
    dre: [
      { item: "Receita Bruta", valor: 3150, tipo: "receita" },
      { item: "(-) Taxa Airbnb (12%)", valor: -378, tipo: "despesa" },
      { item: "(-) Limpeza", valor: -252, tipo: "despesa" },
      { item: "(-) Manutenção", valor: -63, tipo: "despesa" },
      { item: "(-) Condomínio", valor: -189, tipo: "despesa" },
      { item: "(=) Receita Líquida", valor: 2268, tipo: "resultado" },
      { item: "(-) Comissão Gestora (15%)", valor: -340, tipo: "despesa" },
      { item: "(=) Repasse ao Proprietário", valor: 1890, tipo: "repasse" },
    ],
  },
  {
    id: "p3",
    nome: "Roberto Silva",
    email: "roberto.silva@email.com",
    telefone: "(81) 99234-5678",
    imoveisIds: ["3"],
    imoveis: ["Studio Tambaú 302"],
    receitaBrutaMes: 5460,
    repasseMes: 3280,
    statusRepasse: "pendente",
    dataRepasse: "2026-03-30",
    rentabilidadeMedia: 9.2,
    historicoRepasse: [
      { mes: "Out/25", valor: 2460, status: "pago" },
      { mes: "Nov/25", valor: 2880, status: "pago" },
      { mes: "Dez/25", valor: 3900, status: "pago" },
      { mes: "Jan/26", valor: 3540, status: "pago" },
      { mes: "Fev/26", valor: 3120, status: "pago" },
      { mes: "Mar/26", valor: 3280, status: "pendente" },
    ],
    dre: [
      { item: "Receita Bruta", valor: 5460, tipo: "receita" },
      { item: "(-) Taxa Booking (15%)", valor: -819, tipo: "despesa" },
      { item: "(-) Limpeza", valor: -437, tipo: "despesa" },
      { item: "(-) Manutenção", valor: -109, tipo: "despesa" },
      { item: "(-) Condomínio", valor: -327, tipo: "despesa" },
      { item: "(=) Receita Líquida", valor: 3768, tipo: "resultado" },
      { item: "(-) Comissão Gestora (15%)", valor: -565, tipo: "despesa" },
      { item: "(=) Repasse ao Proprietário", valor: 3280, tipo: "repasse" },
    ],
  },
  {
    id: "p4",
    nome: "Mariana Costa",
    email: "mariana.costa@email.com",
    telefone: "(81) 98876-5432",
    imoveisIds: ["4"],
    imoveis: ["Studio Boa Viagem 501"],
    receitaBrutaMes: 4950,
    repasseMes: 2970,
    statusRepasse: "atrasado",
    dataRepasse: "2026-03-05",
    rentabilidadeMedia: 8.8,
    historicoRepasse: [
      { mes: "Out/25", valor: 2280, status: "pago" },
      { mes: "Nov/25", valor: 2640, status: "pago" },
      { mes: "Dez/25", valor: 3480, status: "pago" },
      { mes: "Jan/26", valor: 3120, status: "pago" },
      { mes: "Fev/26", valor: 2856, status: "pago" },
      { mes: "Mar/26", valor: 2970, status: "pendente" },
    ],
    dre: [
      { item: "Receita Bruta", valor: 4950, tipo: "receita" },
      { item: "(-) Taxa Airbnb (12%)", valor: -594, tipo: "despesa" },
      { item: "(-) Limpeza", valor: -396, tipo: "despesa" },
      { item: "(-) Manutenção", valor: -99, tipo: "despesa" },
      { item: "(-) Condomínio", valor: -297, tipo: "despesa" },
      { item: "(=) Receita Líquida", valor: 3564, tipo: "resultado" },
      { item: "(-) Comissão Gestora (15%)", valor: -535, tipo: "despesa" },
      { item: "(=) Repasse ao Proprietário", valor: 2970, tipo: "repasse" },
    ],
  },
];

/* ─── Mensagens ─────────────────────────────────────────── */
export interface Mensagem {
  id: string;
  reservaId?: string;
  hospede: string;
  imovel: string;
  imovelId: string;
  plataforma: "Airbnb" | "Booking" | "Direto";
  avatar: string; // initials
  checkin: string;
  checkout: string;
  ultimaMensagem: string;
  ultimaHora: string; // "14:32" or "ontem" or "22 mar"
  naoLidas: number;
  status: "ativa" | "arquivada";
  mensagens: {
    id: string;
    autor: "hospede" | "host";
    texto: string;
    hora: string;
    lida: boolean;
  }[];
}

export const conversas: Mensagem[] = [
  {
    id: "c1", reservaId: "r2", hospede: "Fernanda Rocha", imovel: "Manaíra 101", imovelId: "im1",
    plataforma: "Airbnb", avatar: "FR", checkin: "2026-03-20", checkout: "2026-03-25",
    ultimaMensagem: "Oi! Qual é o código de entrada do apartamento?",
    ultimaHora: "14:32", naoLidas: 2, status: "ativa",
    mensagens: [
      { id: "m1", autor: "host", texto: "Olá Fernanda! Seja bem-vinda ao Manaíra 101. Estamos ansiosos para recebê-la!", hora: "10:00", lida: true },
      { id: "m2", autor: "hospede", texto: "Obrigada! Estou muito animada. Uma pergunta rápida:", hora: "14:30", lida: true },
      { id: "m3", autor: "hospede", texto: "Oi! Qual é o código de entrada do apartamento?", hora: "14:32", lida: false },
    ],
  },
  {
    id: "c2", reservaId: "r5", hospede: "Paulo Gomes", imovel: "Manaíra 204", imovelId: "im2",
    plataforma: "Airbnb", avatar: "PG", checkin: "2026-03-26", checkout: "2026-03-29",
    ultimaMensagem: "Perfeito, muito obrigado pelas informações!",
    ultimaHora: "ontem", naoLidas: 0, status: "ativa",
    mensagens: [
      { id: "m1", autor: "host", texto: "Olá Paulo! Sua reserva está confirmada para 26/03. Check-in a partir das 14h.", hora: "09:00", lida: true },
      { id: "m2", autor: "hospede", texto: "Ótimo! Vou chegar por volta das 15h. Tem estacionamento?", hora: "11:20", lida: true },
      { id: "m3", autor: "host", texto: "Sim! Temos uma vaga coberta no subsolo. Vou te enviar o código do portão.", hora: "11:45", lida: true },
      { id: "m4", autor: "hospede", texto: "Perfeito, muito obrigado pelas informações!", hora: "12:10", lida: true },
    ],
  },
  {
    id: "c3", reservaId: "r4", hospede: "Juliana Santos", imovel: "Tambaú 302", imovelId: "im3",
    plataforma: "Booking", avatar: "JS", checkin: "2026-03-24", checkout: "2026-03-28",
    ultimaMensagem: "Vocês aceitam early check-in? Chegamos às 11h.",
    ultimaHora: "ontem", naoLidas: 1, status: "ativa",
    mensagens: [
      { id: "m1", autor: "hospede", texto: "Boa tarde! Vi que o check-in é às 14h.", hora: "16:00", lida: true },
      { id: "m2", autor: "hospede", texto: "Vocês aceitam early check-in? Chegamos às 11h.", hora: "16:01", lida: false },
    ],
  },
  {
    id: "c4", reservaId: "r6", hospede: "Natália Viana", imovel: "Manaíra 101", imovelId: "im1",
    plataforma: "Airbnb", avatar: "NV", checkin: "2026-03-28", checkout: "2026-04-02",
    ultimaMensagem: "Pode deixar, obrigada!",
    ultimaHora: "21 mar", naoLidas: 0, status: "ativa",
    mensagens: [
      { id: "m1", autor: "hospede", texto: "Olá! O apartamento aceita pets pequenos?", hora: "09:30", lida: true },
      { id: "m2", autor: "host", texto: "Olá Natália! Infelizmente não aceitamos pets. Mas o apartamento tem tudo para uma estadia confortável!", hora: "10:00", lida: true },
      { id: "m3", autor: "hospede", texto: "Pode deixar, obrigada!", hora: "10:15", lida: true },
    ],
  },
  {
    id: "c5", hospede: "Carlos Mendes", imovel: "Boa Viagem 501", imovelId: "im4",
    plataforma: "Airbnb", avatar: "CM", checkin: "2026-04-10", checkout: "2026-04-15",
    ultimaMensagem: "Tem disponibilidade para essa data?",
    ultimaHora: "20 mar", naoLidas: 1, status: "ativa",
    mensagens: [
      { id: "m1", autor: "hospede", texto: "Olá! Tenho interesse em reservar para abril.", hora: "18:00", lida: true },
      { id: "m2", autor: "hospede", texto: "Tem disponibilidade para essa data?", hora: "18:01", lida: false },
    ],
  },
  {
    id: "c6", reservaId: "r1", hospede: "Marcos Oliveira", imovel: "Boa Viagem 501", imovelId: "im4",
    plataforma: "Airbnb", avatar: "MO", checkin: "2026-03-19", checkout: "2026-03-22",
    ultimaMensagem: "Muito obrigado pela estadia, foi excelente!",
    ultimaHora: "19 mar", naoLidas: 0, status: "arquivada",
    mensagens: [
      { id: "m1", autor: "host", texto: "Olá Marcos! Seja bem-vindo!", hora: "14:00", lida: true },
      { id: "m2", autor: "hospede", texto: "Muito obrigado pela estadia, foi excelente!", hora: "11:00", lida: true },
    ],
  },
];

/* ─── Proprietários V2 (painel avançado) ─────────────────── */
export interface ProprietarioV2 {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  avatar: string; // initials
  imoveisIds: string[]; // which properties they own (maps to imoveis ids "1"-"5")
  taxaGestora: number; // percentage, e.g. 20
  contaBancaria: string;
}

export interface RepasseMensal {
  mes: string; // "2026-01"
  mesLabel: string; // "Jan/26"
  imovelId: string;
  receitaBruta: number;
  despesasImovel: number; // limpeza + manutenção
  despesasFixas: number; // condomínio + internet
  taxaGestora: number; // valor em R$
  repasse: number; // líquido para o proprietário
  noitesOcupadas: number;
  adr: number;
  ocupacao: number; // percentage
}

export const proprietariosV2: ProprietarioV2[] = [
  {
    id: "pv1", nome: "José Silva", email: "jose.silva@email.com",
    telefone: "(83) 99123-4567", avatar: "JS",
    imoveisIds: ["1", "2"], // Manaíra 101, Manaíra 204
    taxaGestora: 20, contaBancaria: "Banco do Brasil · Ag 1234 · CC 56789-0",
  },
  {
    id: "pv2", nome: "Carla Mendes", email: "carla.mendes@email.com",
    telefone: "(83) 98765-4321", avatar: "CM",
    imoveisIds: ["3", "4"], // Tambaú 302, Boa Viagem 501
    taxaGestora: 18, contaBancaria: "Itaú · Ag 0987 · CC 12345-6",
  },
  {
    id: "pv3", nome: "Ricardo Alves", email: "ricardo.alves@email.com",
    telefone: "(83) 97654-3210", avatar: "RA",
    imoveisIds: ["5"], // Boa Viagem 802
    taxaGestora: 22, contaBancaria: "Bradesco · Ag 5678 · CC 98765-4",
  },
];

export const repassesMensais: RepasseMensal[] = [
  // José Silva — Manaíra 101
  { mes: "2025-10", mesLabel: "Out/25", imovelId: "1", receitaBruta: 3800, despesasImovel: 420, despesasFixas: 280, taxaGestora: 760, repasse: 2340, noitesOcupadas: 21, adr: 181, ocupacao: 68 },
  { mes: "2025-11", mesLabel: "Nov/25", imovelId: "1", receitaBruta: 4100, despesasImovel: 380, despesasFixas: 280, taxaGestora: 820, repasse: 2620, noitesOcupadas: 23, adr: 178, ocupacao: 77 },
  { mes: "2025-12", mesLabel: "Dez/25", imovelId: "1", receitaBruta: 5200, despesasImovel: 460, despesasFixas: 280, taxaGestora: 1040, repasse: 3420, noitesOcupadas: 27, adr: 193, ocupacao: 87 },
  { mes: "2026-01", mesLabel: "Jan/26", imovelId: "1", receitaBruta: 4600, despesasImovel: 410, despesasFixas: 280, taxaGestora: 920, repasse: 2990, noitesOcupadas: 24, adr: 192, ocupacao: 77 },
  { mes: "2026-02", mesLabel: "Fev/26", imovelId: "1", receitaBruta: 4200, despesasImovel: 390, despesasFixas: 280, taxaGestora: 840, repasse: 2690, noitesOcupadas: 23, adr: 183, ocupacao: 77 },
  { mes: "2026-03", mesLabel: "Mar/26", imovelId: "1", receitaBruta: 4320, despesasImovel: 350, despesasFixas: 280, taxaGestora: 864, repasse: 2826, noitesOcupadas: 24, adr: 180, ocupacao: 77 },
  // José Silva — Manaíra 204
  { mes: "2025-10", mesLabel: "Out/25", imovelId: "2", receitaBruta: 2600, despesasImovel: 300, despesasFixas: 250, taxaGestora: 520, repasse: 1530, noitesOcupadas: 18, adr: 144, ocupacao: 58 },
  { mes: "2025-11", mesLabel: "Nov/25", imovelId: "2", receitaBruta: 2900, despesasImovel: 280, despesasFixas: 250, taxaGestora: 580, repasse: 1790, noitesOcupadas: 19, adr: 153, ocupacao: 63 },
  { mes: "2025-12", mesLabel: "Dez/25", imovelId: "2", receitaBruta: 3600, despesasImovel: 340, despesasFixas: 250, taxaGestora: 720, repasse: 2290, noitesOcupadas: 24, adr: 150, ocupacao: 77 },
  { mes: "2026-01", mesLabel: "Jan/26", imovelId: "2", receitaBruta: 3200, despesasImovel: 310, despesasFixas: 250, taxaGestora: 640, repasse: 2000, noitesOcupadas: 21, adr: 152, ocupacao: 68 },
  { mes: "2026-02", mesLabel: "Fev/26", imovelId: "2", receitaBruta: 2800, despesasImovel: 290, despesasFixas: 250, taxaGestora: 560, repasse: 1700, noitesOcupadas: 19, adr: 147, ocupacao: 64 },
  { mes: "2026-03", mesLabel: "Mar/26", imovelId: "2", receitaBruta: 3150, despesasImovel: 270, despesasFixas: 250, taxaGestora: 630, repasse: 2000, noitesOcupadas: 21, adr: 150, ocupacao: 68 },
  // Carla Mendes — Tambaú 302
  { mes: "2025-10", mesLabel: "Out/25", imovelId: "3", receitaBruta: 4200, despesasImovel: 380, despesasFixas: 300, taxaGestora: 756, repasse: 2764, noitesOcupadas: 22, adr: 191, ocupacao: 71 },
  { mes: "2025-11", mesLabel: "Nov/25", imovelId: "3", receitaBruta: 4500, despesasImovel: 360, despesasFixas: 300, taxaGestora: 810, repasse: 3030, noitesOcupadas: 24, adr: 188, ocupacao: 80 },
  { mes: "2025-12", mesLabel: "Dez/25", imovelId: "3", receitaBruta: 5800, despesasImovel: 420, despesasFixas: 300, taxaGestora: 1044, repasse: 4036, noitesOcupadas: 28, adr: 207, ocupacao: 90 },
  { mes: "2026-01", mesLabel: "Jan/26", imovelId: "3", receitaBruta: 5200, despesasImovel: 400, despesasFixas: 300, taxaGestora: 936, repasse: 3564, noitesOcupadas: 26, adr: 200, ocupacao: 84 },
  { mes: "2026-02", mesLabel: "Fev/26", imovelId: "3", receitaBruta: 4800, despesasImovel: 380, despesasFixas: 300, taxaGestora: 864, repasse: 3256, noitesOcupadas: 25, adr: 192, ocupacao: 83 },
  { mes: "2026-03", mesLabel: "Mar/26", imovelId: "3", receitaBruta: 5460, despesasImovel: 360, despesasFixas: 300, taxaGestora: 983, repasse: 3817, noitesOcupadas: 26, adr: 210, ocupacao: 84 },
  // Carla Mendes — Boa Viagem 501
  { mes: "2025-10", mesLabel: "Out/25", imovelId: "4", receitaBruta: 3800, despesasImovel: 340, despesasFixas: 280, taxaGestora: 684, repasse: 2496, noitesOcupadas: 20, adr: 190, ocupacao: 65 },
  { mes: "2025-11", mesLabel: "Nov/25", imovelId: "4", receitaBruta: 4100, despesasImovel: 320, despesasFixas: 280, taxaGestora: 738, repasse: 2762, noitesOcupadas: 22, adr: 186, ocupacao: 73 },
  { mes: "2025-12", mesLabel: "Dez/25", imovelId: "4", receitaBruta: 5500, despesasImovel: 380, despesasFixas: 280, taxaGestora: 990, repasse: 3850, noitesOcupadas: 26, adr: 212, ocupacao: 84 },
  { mes: "2026-01", mesLabel: "Jan/26", imovelId: "4", receitaBruta: 4900, despesasImovel: 360, despesasFixas: 280, taxaGestora: 882, repasse: 3378, noitesOcupadas: 24, adr: 204, ocupacao: 77 },
  { mes: "2026-02", mesLabel: "Fev/26", imovelId: "4", receitaBruta: 4500, despesasImovel: 340, despesasFixas: 280, taxaGestora: 810, repasse: 3070, noitesOcupadas: 22, adr: 205, ocupacao: 73 },
  { mes: "2026-03", mesLabel: "Mar/26", imovelId: "4", receitaBruta: 4950, despesasImovel: 320, despesasFixas: 280, taxaGestora: 891, repasse: 3459, noitesOcupadas: 24, adr: 206, ocupacao: 77 },
  // Ricardo Alves — Boa Viagem 802
  { mes: "2025-10", mesLabel: "Out/25", imovelId: "5", receitaBruta: 2000, despesasImovel: 280, despesasFixas: 260, taxaGestora: 440, repasse: 1020, noitesOcupadas: 13, adr: 154, ocupacao: 42 },
  { mes: "2025-11", mesLabel: "Nov/25", imovelId: "5", receitaBruta: 2100, despesasImovel: 260, despesasFixas: 260, taxaGestora: 462, repasse: 1118, noitesOcupadas: 14, adr: 150, ocupacao: 45 },
  { mes: "2025-12", mesLabel: "Dez/25", imovelId: "5", receitaBruta: 2700, despesasImovel: 300, despesasFixas: 260, taxaGestora: 594, repasse: 1546, noitesOcupadas: 17, adr: 159, ocupacao: 55 },
  { mes: "2026-01", mesLabel: "Jan/26", imovelId: "5", receitaBruta: 2400, despesasImovel: 280, despesasFixas: 260, taxaGestora: 528, repasse: 1332, noitesOcupadas: 15, adr: 160, ocupacao: 48 },
  { mes: "2026-02", mesLabel: "Fev/26", imovelId: "5", receitaBruta: 2200, despesasImovel: 260, despesasFixas: 260, taxaGestora: 484, repasse: 1196, noitesOcupadas: 14, adr: 157, ocupacao: 45 },
  { mes: "2026-03", mesLabel: "Mar/26", imovelId: "5", receitaBruta: 2520, despesasImovel: 240, despesasFixas: 260, taxaGestora: 554, repasse: 1466, noitesOcupadas: 16, adr: 158, ocupacao: 52 },
];
