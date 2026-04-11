import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? 'placeholder'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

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
  imovel_id: string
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
  imoveis?: Imovel
}
