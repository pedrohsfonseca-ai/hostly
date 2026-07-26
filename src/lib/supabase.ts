import { createBrowserClient } from '@supabase/ssr'

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co'
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? 'placeholder'

/**
 * Cliente de browser.
 *
 * `createBrowserClient` do @supabase/ssr guarda a sessão em COOKIE, não em
 * localStorage — é o que permite o middleware e as rotas de servidor lerem
 * a mesma sessão. Trocar isto por `createClient` volta a isolar a sessão no
 * browser e o middleware deixa de ver o utilizador.
 */
export const supabase = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// Types
export type Proprietario = {
  id: string
  nome: string
  email: string
  telefone: string | null
  taxa_gestora: number
  conta_bancaria: string | null
  created_at: string
}

export type Imovel = {
  id: string
  nome: string
  cidade: string
  bairro: string
  proprietario_id: string | null
  status: 'ocupado' | 'disponivel' | 'limpeza' | 'manutencao'
  plataforma: 'Airbnb' | 'Booking' | 'Direto' | null
  diaria: number | null
  avaliacao: number | null
  foto: string | null
  created_at: string
  ical_url?: string | null
  ical_last_sync?: string | null
  tipo_imovel?: 'estudio' | 'apartamento' | 'casa' | 'kitnet' | 'loft' | 'cobertura' | 'quarto' | null
  num_quartos?: number | null
  num_banheiros?: number | null
  capacidade_max?: number | null
  area_m2?: number | null
  estado?: string | null
  data_entrada?: string | null
  meta_ocupacao?: number | null
  meta_adr?: number | null
  valor_imovel?: number | null
  proprietarios?: Proprietario
}

export type Reserva = {
  id: string
  imovel_id: string
  hospede: string
  checkin: string
  checkout: string
  valor: number | null
  plataforma: 'Airbnb' | 'Booking' | 'Direto' | null
  status: 'confirmada' | 'em_andamento' | 'pendente' | 'cancelada' | 'concluida'
  pagamento: 'recebido' | 'pendente' | 'atrasado' | null
  avaliacao: number | null
  created_at: string
  tipo?: 'reserva' | 'bloqueio' | null
  ical_uid?: string | null
  airbnb_confirmation_code?: string | null
  data_reserva?: string | null
  tarifa_limpeza?: number | null
  origem_pais?: string | null
  cancelamento_motivo?: string | null
  data_cancelamento?: string | null
  stay_code?: string | null
  codigo_confirmacao?: string | null
  num_adultos?: number | null
  num_criancas?: number | null
  comissao?: number | null
  hospede_telefone?: string | null
  hospede_email?: string | null
  imoveis?: Imovel
}

export type Despesa = {
  id: string
  imovel_id: string
  categoria: 'taxa_plataforma' | 'condominio' | 'internet' | 'limpeza' | 'manutencao' | 'outros'
  descricao: string
  valor: number
  data: string
  created_at: string
  imoveis?: Imovel
}

export type Tarefa = {
  id: string
  reserva_id: string | null
  imovel_id: string | null
  proprietario_id?: string | null
  nome: string
  categoria: 'gestao' | 'limpeza' | 'manutencao' | null
  responsavel: string
  data: string
  status: 'pendente' | 'feita'
  created_at: string
  imoveis?: Imovel
  reservas?: Reserva
}

export type Manutencao = {
  id: string
  imovel_id: string
  titulo: string
  descricao: string | null
  criticidade: 'urgente' | 'programada' | 'baixa'
  status: 'aberta' | 'em_andamento' | 'concluida'
  responsavel: string
  data_abertura: string
  data_prevista: string | null
  created_at: string
  imoveis?: Imovel
}

export type RepasseMensal = {
  id: string
  mes: string
  imovel_id: string
  receita_bruta: number | null
  despesas_imovel: number | null
  despesas_fixas: number | null
  taxa_gestora_valor: number | null
  repasse: number | null
  noites_ocupadas: number | null
  adr: number | null
  ocupacao: number | null
  created_at: string
  repasse_status?: 'pago' | 'pendente' | 'atrasado' | null
  noites_disponiveis?: number | null
  revpar?: number | null
  reservas_count?: number | null
  lead_time_medio?: number | null
  adr_airbnb?: number | null
  adr_booking?: number | null
  adr_direto?: number | null
  receita_liquida?: number | null
  imoveis?: Imovel
}
