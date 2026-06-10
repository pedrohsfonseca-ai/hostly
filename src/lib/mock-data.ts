/* ─────────────────────────────────────────────────────────
   HOSTLY — Mock Data
   Dados de demonstração usados apenas por:
   - /api/airbnb/sync e /api/airbnb/threads (rotas demo até a API real)
   - admin/mensagens (tipo Mensagem)
   - admin/configuracoes (labels de gatilho/categoria)
   Os dados de produção vêm do Supabase via src/lib/queries.ts.
   ───────────────────────────────────────────────────────── */

/* ── Reservas demo (rota /api/airbnb/sync) ─────────────── */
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

/* ── Labels de gatilho/categoria (admin/configuracoes) ──── */
export type TarefaGatilho =
  | "confirmacao"
  | "1d_antes_checkin"
  | "dia_checkin"
  | "dia_checkout"
  | "1d_antes_checkout";

export type TarefaCategoria = "gestao" | "limpeza" | "manutencao";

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

/* ─── Mensagens demo (rotas /api/airbnb/* e admin/mensagens) ── */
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
