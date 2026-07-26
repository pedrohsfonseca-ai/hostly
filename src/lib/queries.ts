import { supabase } from './supabase'
import bcrypt from 'bcryptjs'
import { isDemoMode, makeDemoReservas, makeDemoDespesas } from './demo-data'

/** A conta existe, mas a senha gravada não é um hash bcrypt. */
export class SenhaNaoConfiguradaError extends Error {
  constructor() {
    super('Senha não configurada para esta conta. A gestora precisa defini-la pelo painel.')
    this.name = 'SenhaNaoConfiguradaError'
  }
}

/* ─── Client-side in-memory cache (TTL: 3 min) ─────────────── */
const CACHE_TTL = 3 * 60 * 1000
const _cache = new Map<string, { data: unknown; ts: number }>()

/** Executa fn() uma vez e reutiliza o resultado por CACHE_TTL. Preserva tipos. */
async function withCache<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const e = _cache.get(key)
  if (e && Date.now() - e.ts < CACHE_TTL) return e.data as T
  const result = await fn()
  _cache.set(key, { data: result, ts: Date.now() })
  return result
}

export function invalidateCache(...keys: string[]) {
  if (keys.length === 0) _cache.clear()
  else keys.forEach((k) => _cache.delete(k))
}

/* ─── Helpers ──────────────────────────────────────────────── */
function diffDays(a: string, b: string) {
  return Math.round((new Date(b + 'T12:00:00').getTime() - new Date(a + 'T12:00:00').getTime()) / 86400000)
}

function getAvatar(nome: string) {
  const parts = nome.trim().split(' ')
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase()
}

/** Returns last N months as [{ key: "2026-03", label: "Mar/26" }] oldest→newest */
export function getLastNMonths(n: number) {
  const months = []
  const now = new Date()
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const label = d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' })
      .replace('. ', '/').replace('.', '/')
    months.push({ key, label })
  }
  return months
}

export function today() {
  return new Date().toISOString().split('T')[0]
}

export function addDays(dateStr: string, n: number) {
  const d = new Date(dateStr + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return d.toISOString().split('T')[0]
}

/* ─── Base fetches (return Supabase rows as-is, with joins) ─ */

export function fetchImoveis() {
  return withCache('imoveis', async () => {
    const { data, error } = await supabase
      .from('imoveis')
      .select('*, proprietarios(id, nome, email, telefone, taxa_gestora, conta_bancaria)')
      .order('nome')
    if (error) throw error
    return (data ?? []).map((im) => ({
      id: im.id as string,
      nome: im.nome as string,
      cidade: im.cidade as string,
      bairro: im.bairro as string,
      proprietarioId: im.proprietario_id as string | null,
      proprietario: im.proprietarios
        ? (im.proprietarios as any).nome as string
        : null,
      status: im.status as string,
      plataforma: im.plataforma as string | null,
      plataformas: ((im as any).plataformas as string[] | null) ?? (im.plataforma ? [im.plataforma as string] : []),
      diaria: im.diaria as number | null,
      avaliacao: im.avaliacao as number | null,
      foto: im.foto as string | null,
      icalUrl:     (im as any).ical_url     as string | null,
      valorImovel: (im as any).valor_imovel as number | null,
      totalReservas: 0,
    }))
  })
}

export type ImoveiRow = Awaited<ReturnType<typeof fetchImoveis>>[number]

export function fetchProprietarios() {
  return withCache('proprietarios', async () => {
    const { data, error } = await supabase
      .from('proprietarios')
      // Colunas explícitas — nunca traz a coluna `senha` (hash) para o cliente.
      .select('id, nome, email, telefone, taxa_gestora, conta_bancaria, imoveis(id)')
      .order('nome')
    if (error) throw error
    return (data ?? []).map((p) => ({
      id: p.id as string,
      nome: p.nome as string,
      email: p.email as string,
      telefone: (p.telefone ?? '') as string,
      taxaGestora: p.taxa_gestora as number,
      contaBancaria: (p.conta_bancaria ?? '') as string,
      avatar: getAvatar(p.nome as string),
      imoveisIds: ((p.imoveis as any[]) ?? []).map((im: any) => im.id as string),
    }))
  })
}

export type ProprietarioRow = Awaited<ReturnType<typeof fetchProprietarios>>[number]

export async function fetchAdminByCredentials(email: string, senha: string) {
  const { data, error } = await supabase
    .from('admins')
    .select('id, nome, email, senha')
    .ilike('email', email.trim())
    .limit(1)
  if (error || !data || data.length === 0) return null
  const a = data[0]
  if (!isSenhaUtilizavel(a.senha)) {
    throw new SenhaNaoConfiguradaError()
  }
  const ok = await bcrypt.compare(senha, a.senha as string)
  if (!ok) return null
  return {
    id: a.id as string,
    nome: a.nome as string,
    email: a.email as string,
  }
}

export type AdminRow = NonNullable<Awaited<ReturnType<typeof fetchAdminByCredentials>>>

export async function fetchAdmins() {
  const { data, error } = await supabase
    .from('admins')
    .select('id, nome, email, created_at')
    .order('created_at')
  if (error) throw error
  return (data ?? []).map((a) => ({
    id: a.id as string,
    nome: a.nome as string,
    email: a.email as string,
    createdAt: a.created_at as string,
  }))
}

export async function createAdmin(nome: string, email: string, senha: string): Promise<void> {
  const hash = await bcrypt.hash(senha.trim(), 12)
  const { error } = await supabase.from('admins').insert([{ nome: nome.trim(), email: email.trim().toLowerCase(), senha: hash }])
  if (error) throw error
}

export async function updateAdminSenha(id: string, senhaAtual: string, novaSenha: string): Promise<void> {
  const { data, error } = await supabase.from('admins').select('senha').eq('id', id).single()
  if (error || !data) throw new Error('Admin não encontrado')
  const ok = await bcrypt.compare(senhaAtual, (data.senha ?? '') as string)
  if (!ok) throw new Error('Senha atual incorrecta')
  const hash = await bcrypt.hash(novaSenha.trim(), 12)
  const { error: updErr } = await supabase.from('admins').update({ senha: hash }).eq('id', id)
  if (updErr) throw updErr
}

export async function deleteAdmin(id: string): Promise<void> {
  // garante que fica pelo menos 1 admin
  const { count } = await supabase.from('admins').select('id', { count: 'exact', head: true })
  if ((count ?? 0) <= 1) throw new Error('Não é possível remover o único admin')
  const { error } = await supabase.from('admins').delete().eq('id', id)
  if (error) throw error
}

export async function fetchProprietarioByCredentials(email: string, senha: string): Promise<ProprietarioRow | null> {
  const { data, error } = await supabase
    .from('proprietarios')
    .select('*, imoveis(id)')
    .ilike('email', email.trim())
    .limit(1)
  if (error || !data || data.length === 0) return null
  const p = data[0]
  // A conta existe mas a coluna `senha` não guarda um hash bcrypt — quase
  // sempre porque alguém escreveu a senha em texto puro direto no Supabase.
  // Sem isto, o utilizador vê "senha incorreta" para sempre, sem pista.
  if (!isSenhaUtilizavel(p.senha)) {
    throw new SenhaNaoConfiguradaError()
  }
  const ok = await bcrypt.compare(senha, p.senha as string)
  if (!ok) return null
  return {
    id: p.id as string,
    nome: p.nome as string,
    email: p.email as string,
    telefone: (p.telefone ?? '') as string,
    taxaGestora: p.taxa_gestora as number,
    contaBancaria: (p.conta_bancaria ?? '') as string,
    avatar: getAvatar(p.nome as string),
    imoveisIds: ((p.imoveis as any[]) ?? []).map((im: any) => im.id as string),
  }
}

export function fetchReservas() {
  return withCache('reservas', async () => {
    // Modo demo (só dev, ver src/lib/demo-data.ts): gera histórico sobre os
    // imóveis reais, para as telas financeiras terem números.
    if (isDemoMode()) {
      const imoveis = await fetchImoveis()
      const demo = makeDemoReservas(imoveis)
      return demo.map((r) => ({
        ...r,
        imovelData: imoveis.find((i) => i.id === r.imovelId) as any,
        stayCode: null as string | null,
        codigoConfirmacao: null as string | null,
        numAdultos: 2 as number | null,
        numCriancas: 0,
        comissao: null as number | null,
        hospedeTelefone: null as string | null,
        hospedeEmail: null as string | null,
      }))
    }

    const { data, error } = await supabase
      .from('reservas')
      .select('*, imoveis(id, nome, bairro, cidade, foto, plataforma)')
      .order('checkin')
    if (error) throw error
    return (data ?? []).map((r) => ({
      id: r.id as string,
      imovelId: r.imovel_id as string,
      imovel: r.imoveis ? (r.imoveis as any).nome as string : '',
      imovelData: r.imoveis as any,
      hospede: r.hospede as string,
      checkin: r.checkin as string,
      checkout: r.checkout as string,
      valor: (r.valor ?? 0) as number,
      plataforma: (r.plataforma ?? 'Direto') as string,
      status: r.status as string,
      pagamento: (r.pagamento ?? 'pendente') as string,
      avaliacao: r.avaliacao as number | null,
      tipo: (r.tipo ?? 'reserva') as string,
      stayCode: (r.stay_code ?? null) as string | null,
      codigoConfirmacao: (r.codigo_confirmacao ?? null) as string | null,
      numAdultos: (r.num_adultos ?? null) as number | null,
      numCriancas: (r.num_criancas ?? 0) as number,
      comissao: (r.comissao ?? null) as number | null,
      hospedeTelefone: (r.hospede_telefone ?? null) as string | null,
      hospedeEmail: (r.hospede_email ?? null) as string | null,
    }))
  })
}

export type ReservaRow = Awaited<ReturnType<typeof fetchReservas>>[number]

// ─── Reserva tarefa templates ────────────────────────────────────────────────

export type ReservaTarefaTemplate = {
  id: string
  nome: string
  gatilho: 'confirmacao' | '1d_antes_checkin' | 'dia_checkin' | '1d_antes_checkout' | 'dia_checkout'
  categoria: 'gestao' | 'limpeza' | 'manutencao'
  responsavel: string
  ativo: boolean
  ordem: number
}

export async function fetchReservaTarefaTemplates(): Promise<ReservaTarefaTemplate[]> {
  const { data, error } = await supabase
    .from('reserva_tarefa_templates')
    .select('*')
    .order('ordem')
  if (error) throw error
  return (data ?? []) as ReservaTarefaTemplate[]
}

export async function insertReservaTarefaTemplate(
  payload: Omit<ReservaTarefaTemplate, 'id'>
): Promise<void> {
  const { error } = await supabase.from('reserva_tarefa_templates').insert([payload])
  if (error) throw error
}

export async function updateReservaTarefaTemplate(
  id: string,
  payload: Partial<Omit<ReservaTarefaTemplate, 'id'>>
): Promise<void> {
  const { error } = await supabase.from('reserva_tarefa_templates').update(payload).eq('id', id)
  if (error) throw error
}

export async function deleteReservaTarefaTemplate(id: string): Promise<void> {
  const { error } = await supabase.from('reserva_tarefa_templates').delete().eq('id', id)
  if (error) throw error
}

/** Calcula a data de uma tarefa com base no gatilho e nas datas da reserva. */
function gatilhoToDate(
  gatilho: ReservaTarefaTemplate['gatilho'],
  checkin: string,
  checkout: string
): string {
  const addDaysLocal = (dateStr: string, days: number) => {
    const d = new Date(dateStr + 'T12:00:00')
    d.setDate(d.getDate() + days)
    return d.toISOString().slice(0, 10)
  }
  switch (gatilho) {
    case 'confirmacao':        return new Date().toISOString().slice(0, 10)
    case '1d_antes_checkin':   return addDaysLocal(checkin, -1)
    case 'dia_checkin':        return checkin
    case '1d_antes_checkout':  return addDaysLocal(checkout, -1)
    case 'dia_checkout':       return checkout
  }
}

/**
 * Cria automaticamente as tarefas para uma reserva com base nos templates ativos.
 * Chamado após insert de reserva (manual ou via iCal sync).
 */
export async function criarTarefasParaReserva(
  reservaId: string,
  checkin: string,
  checkout: string,
  imovelId: string
): Promise<void> {
  const templates = await fetchReservaTarefaTemplates()
  const ativos = templates.filter((t) => t.ativo)
  if (ativos.length === 0) return

  const rows = ativos.map((t) => ({
    nome:         t.nome,
    categoria:    t.categoria,
    responsavel:  t.responsavel || '',
    data:         gatilhoToDate(t.gatilho, checkin, checkout),
    status:       'pendente' as const,
    reserva_id:   reservaId,
    imovel_id:    imovelId,
  }))

  const { error } = await supabase.from('tarefas').insert(rows)
  if (error) throw error
  invalidateCache('tarefas')
}

// ─── Reservas ─────────────────────────────────────────────────────────────────

export async function insertReserva(payload: {
  imovel_id: string
  hospede: string
  checkin: string
  checkout: string
  valor: number
  plataforma: string
  status: string
  pagamento: string
  stay_code?: string
  codigo_confirmacao?: string
  num_adultos?: number
  num_criancas?: number
  comissao?: number
  hospede_telefone?: string
  hospede_email?: string
  tarifa_limpeza?: number
  origem_pais?: string
}): Promise<void> {
  // data_reserva = hoje: captura o lead time para reservas criadas manualmente
  const payloadWithDate = {
    ...payload,
    data_reserva: new Date().toISOString().slice(0, 10),
  }
  const { data, error } = await supabase.from('reservas').insert([payloadWithDate]).select('id').single()
  if (error) throw error
  invalidateCache('reservas')
  // Auto-criar tarefas a partir dos templates
  try {
    await criarTarefasParaReserva(
      (data as { id: string }).id,
      payload.checkin,
      payload.checkout,
      payload.imovel_id
    )
  } catch {
    // Falha na criação de tarefas não bloqueia a reserva
  }
}

export async function insertImovel(payload: {
  nome: string
  cidade: string
  bairro: string
  proprietario_id: string | null
  status: string
  plataforma: string | null
  plataformas: string[]
  diaria: number | null
  foto: string | null
}): Promise<void> {
  const { error } = await supabase.from('imoveis').insert([payload])
  if (error) throw error
  invalidateCache('imoveis')
}

export async function updateImovel(id: string, payload: {
  nome?: string
  cidade?: string
  bairro?: string
  proprietario_id?: string | null
  status?: string
  plataforma?: string | null
  plataformas?: string[]
  diaria?: number | null
  foto?: string | null
  avaliacao?: number | null
  ical_url?: string | null
  valor_imovel?: number | null
}): Promise<void> {
  const { error } = await supabase.from('imoveis').update(payload).eq('id', id)
  if (error) throw error
  invalidateCache('imoveis')
}

export async function fetchDocumentos(proprietarioId: string) {
  const { data, error } = await supabase
    .from('documentos')
    .select('*, imoveis(id, nome)')
    .eq('proprietario_id', proprietarioId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map((d) => ({
    id:            d.id             as string,
    proprietarioId: d.proprietario_id as string,
    imovelId:      d.imovel_id      as string | null,
    imovelNome:    d.imoveis ? (d.imoveis as { nome: string }).nome : null,
    nome:          d.nome           as string,
    tipo:          d.tipo           as 'contrato' | 'comprovante' | 'outro',
    arquivoUrl:    d.arquivo_url    as string | null,
    tamanhoBytes:  d.tamanho_bytes  as number | null,
    createdAt:     d.created_at     as string,
  }))
}

export type DocumentoRow = Awaited<ReturnType<typeof fetchDocumentos>>[number]

export async function insertDocumento(payload: {
  proprietario_id: string
  imovel_id?: string | null
  nome: string
  tipo: 'contrato' | 'comprovante' | 'outro'
  arquivo_url?: string | null
  tamanho_bytes?: number | null
}): Promise<void> {
  const { error } = await supabase.from('documentos').insert([payload])
  if (error) throw error
}

export async function deleteDocumento(id: string): Promise<void> {
  const { error } = await supabase.from('documentos').delete().eq('id', id)
  if (error) throw error
}

export async function insertBloqueio(payload: {
  imovel_id: string
  checkin: string
  checkout: string
  motivo?: string
}): Promise<void> {
  const { error } = await supabase.from('reservas').insert([{
    imovel_id: payload.imovel_id,
    hospede: payload.motivo?.trim() || 'Uso Próprio',
    checkin: payload.checkin,
    checkout: payload.checkout,
    valor: 0,
    plataforma: 'Direto',
    status: 'confirmada',
    pagamento: 'pendente',
    tipo: 'bloqueio',
    data_reserva: today(),
  }])
  if (error) throw error
  invalidateCache('reservas')
}

export async function deleteBloqueio(id: string): Promise<void> {
  const { error } = await supabase
    .from('reservas')
    .delete()
    .eq('id', id)
    .eq('tipo', 'bloqueio') // só apaga bloqueios, nunca reservas reais
  if (error) throw error
  invalidateCache('reservas')
}

export async function insertDespesa(payload: {
  imovel_id: string
  categoria: string
  descricao: string
  valor: number
  data: string
}): Promise<void> {
  const { error } = await supabase.from('despesas').insert([payload])
  if (error) throw error
  invalidateCache('despesas')
}

export function fetchDespesas() {
  return withCache('despesas', async () => {
    if (isDemoMode()) {
      const [imoveis, reservas] = await Promise.all([fetchImoveis(), fetchReservas()])
      return makeDemoDespesas(imoveis, reservas)
    }

    const { data, error } = await supabase
      .from('despesas')
      .select('*, imoveis(id, nome)')
      .order('data', { ascending: false })
    if (error) throw error
    return (data ?? []).map((d) => ({
      id: d.id as string,
      imovelId: d.imovel_id as string,
      imovel: d.imoveis ? (d.imoveis as any).nome as string : '',
      categoria: d.categoria as string,
      descricao: d.descricao as string,
      valor: d.valor as number,
      data: d.data as string,
    }))
  })
}

export type DespesaRow = Awaited<ReturnType<typeof fetchDespesas>>[number]

/** Despesas dos imóveis de um proprietário, opcionalmente filtradas por mês (YYYY-MM). */
export async function fetchDespesasByImoveis(imovelIds: string[], mes?: string) {
  if (isDemoMode()) {
    const all = await fetchDespesas()
    return all
      .filter((d) => imovelIds.includes(d.imovelId) && (!mes || d.data.startsWith(mes)))
      .sort((a, b) => b.data.localeCompare(a.data))
      .map((d) => ({
        id: d.id,
        imovelId: d.imovelId,
        categoria: d.categoria,
        descricao: d.descricao,
        valor: d.valor,
        data: d.data,
      }))
  }

  let q = supabase
    .from('despesas')
    .select('id, imovel_id, categoria, descricao, valor, data')
    .in('imovel_id', imovelIds)
    .order('data', { ascending: false })
  if (mes) {
    const [y, m] = mes.split('-').map(Number)
    const lastDay = new Date(y, m, 0).getDate() // último dia real do mês (evita 02-31 inválido)
    q = q.gte('data', `${mes}-01`).lte('data', `${mes}-${String(lastDay).padStart(2, '0')}`)
  }
  const { data, error } = await q
  if (error) throw error
  return (data ?? []).map((d) => ({
    id: d.id as string,
    imovelId: d.imovel_id as string,
    categoria: d.categoria as string,
    descricao: d.descricao as string,
    valor: d.valor as number,
    data: d.data as string,
  }))
}

export type DespesaOwnerRow = Awaited<ReturnType<typeof fetchDespesasByImoveis>>[number]

export function fetchTarefas() {
  return withCache('tarefas', async () => {
    const { data, error } = await supabase
      .from('tarefas')
      .select('*, imoveis(id, nome), reservas(id, hospede), proprietarios(id, nome)')
      .order('data')
    if (error) throw error
    return (data ?? []).map((t) => ({
      id: t.id as string,
      reservaId: t.reserva_id as string | null,
      imovelId: (t.imovel_id ?? null) as string | null,
      imovel: t.imoveis ? (t.imoveis as any).nome as string : '',
      hospede: t.reservas ? (t.reservas as any).hospede as string : null,
      proprietarioId: (t.proprietario_id ?? null) as string | null,
      nome: t.nome as string,
      categoria: (t.categoria ?? 'gestao') as 'gestao' | 'limpeza' | 'manutencao',
      responsavel: t.responsavel as string,
      data: t.data as string,
      status: t.status as 'pendente' | 'feita',
    }))
  })
}

export type TarefaRow = Awaited<ReturnType<typeof fetchTarefas>>[number]

export function fetchManutencoes() {
  return withCache('manutencoes', async () => {
    const { data, error } = await supabase
      .from('manutencoes')
      .select('*, imoveis(id, nome)')
      .order('data_abertura', { ascending: false })
    if (error) throw error
    return (data ?? []).map((m) => ({
      id: m.id as string,
      imovelId: m.imovel_id as string,
      imovel: m.imoveis ? (m.imoveis as any).nome as string : '',
      titulo: m.titulo as string,
      descricao: (m.descricao ?? '') as string,
      criticidade: m.criticidade as 'urgente' | 'programada' | 'baixa',
      status: m.status as 'aberta' | 'em_andamento' | 'concluida',
      responsavel: m.responsavel as string,
      dataAbertura: m.data_abertura as string,
      dataPrevista: m.data_prevista as string | null,
    }))
  })
}

export type ManutencaoRow = Awaited<ReturnType<typeof fetchManutencoes>>[number]

/**
 * Repasse mensal computado AO VIVO a partir de reservas + despesas.
 *
 * Fonte única de verdade: nada é lido de `repasses_mensais` (tabela legada
 * só com seed). Qualquer reserva ou despesa nova reflecte-se imediatamente
 * em todo o painel do proprietário e nos relatórios — sem fechar mês à mão.
 *
 * Fórmula (confirmada com o seed original):
 *   taxaGestora = receitaBruta × (taxa% do proprietário)   [sobre o BRUTO]
 *   repasse     = receitaBruta − despesasImovel − despesasFixas − taxaGestora
 *
 * Buckets de despesa (soma = total, nada é perdido):
 *   despesasFixas  = condominio + internet
 *   despesasImovel = limpeza + manutencao + taxa_plataforma + outros
 */
const DESPESAS_FIXAS = new Set(['condominio', 'internet'])

export function computeRepassesMensais(
  reservas: ReservaRow[],
  despesas: DespesaRow[],
  imoveis: ImoveiRow[],
  proprietarios: ProprietarioRow[],
) {
  // Conjunto de meses (YYYY-MM) com qualquer actividade
  const meses = new Set<string>()
  for (const r of reservas) if (r.checkin) meses.add(r.checkin.slice(0, 7))
  for (const d of despesas)  if (d.data)    meses.add(d.data.slice(0, 7))

  const todayMonth = today().slice(0, 7)
  const rows: RepasseRow[] = []

  for (const im of imoveis) {
    const owner = proprietarios.find((p) => p.id === im.proprietarioId)
    const taxaPct = owner?.taxaGestora ?? 0

    for (const mes of meses) {
      const imRes = reservas.filter(
        (r) =>
          r.imovelId === im.id &&
          r.status !== 'cancelada' &&
          r.tipo !== 'bloqueio' &&
          r.checkin.startsWith(mes),
      )
      const imDesp = despesas.filter((d) => d.imovelId === im.id && d.data.startsWith(mes))

      const receitaBruta = imRes.reduce((s, r) => s + r.valor, 0)

      // Salta (imóvel, mês) sem qualquer movimento
      if (receitaBruta === 0 && imDesp.length === 0) continue

      const noitesOcupadas = imRes.reduce((s, r) => s + Math.max(0, diffDays(r.checkin, r.checkout)), 0)
      const despesasFixas  = imDesp.filter((d) => DESPESAS_FIXAS.has(d.categoria)).reduce((s, d) => s + d.valor, 0)
      const despesasImovel = imDesp.filter((d) => !DESPESAS_FIXAS.has(d.categoria)).reduce((s, d) => s + d.valor, 0)

      const taxaGestora = Math.round(receitaBruta * (taxaPct / 100) * 100) / 100
      const repasse = Math.round((receitaBruta - despesasImovel - despesasFixas - taxaGestora) * 100) / 100

      const [yr, mo] = mes.split('-').map(Number)
      const daysInMonth = new Date(yr, mo, 0).getDate()
      const ocupacao = daysInMonth > 0 ? Math.min(100, Math.round((noitesOcupadas / daysInMonth) * 100)) : 0
      const adr = noitesOcupadas > 0 ? Math.round(receitaBruta / noitesOcupadas) : 0

      rows.push({
        id: `${im.id}-${mes}`,
        mes,
        imovelId: im.id,
        imovel: im.nome,
        imovelData: im,
        receitaBruta,
        despesasImovel,
        despesasFixas,
        taxaGestora,
        repasse,
        noitesOcupadas,
        adr,
        ocupacao,
        // Repasse pago no dia 10 do mês seguinte → meses passados = pago
        repasseStatus: (mes < todayMonth ? 'pago' : 'pendente') as 'pago' | 'pendente' | 'atrasado',
      })
    }
  }

  // Ordenar por mês desc (compatível com o comportamento anterior)
  return rows.sort((a, b) => b.mes.localeCompare(a.mes))
}

export interface RepasseRow {
  id: string
  mes: string
  imovelId: string
  imovel: string
  imovelData: ImoveiRow
  receitaBruta: number
  despesasImovel: number
  despesasFixas: number
  taxaGestora: number
  repasse: number
  noitesOcupadas: number
  adr: number
  ocupacao: number
  repasseStatus: 'pago' | 'pendente' | 'atrasado'
}

/**
 * Mantém a assinatura `() => Promise<RepasseRow[]>` que todos os consumidores
 * já usam — mas agora computa ao vivo. SEM cache próprio: as 4 fontes
 * (reservas, despesas, imóveis, proprietários) já têm cache individual e
 * são invalidadas nas mutações, portanto o repasse reflecte sempre o estado
 * actual sem risco de ficar preso a dados antigos.
 */
export async function fetchRepassesMensais(): Promise<RepasseRow[]> {
  const [reservas, despesas, imoveis, proprietarios] = await Promise.all([
    fetchReservas(),
    fetchDespesas(),
    fetchImoveis(),
    fetchProprietarios(),
  ])
  return computeRepassesMensais(reservas, despesas, imoveis, proprietarios)
}

/* ─── Computed metrics ──────────────────────────────────────── */

export function computeFaturamentoMensal(
  reservas: ReservaRow[],
  despesas: DespesaRow[],
  n = 6
) {
  return getLastNMonths(n).map(({ key, label }) => {
    const bruto = reservas
      .filter((r) => r.checkin.startsWith(key) && r.status !== 'cancelada' && r.tipo !== 'bloqueio')
      .reduce((s, r) => s + r.valor, 0)
    const totalDesp = despesas
      .filter((d) => d.data.startsWith(key))
      .reduce((s, d) => s + d.valor, 0)
    const liquido = Math.max(0, bruto - totalDesp)
    return { mes: label, bruto, liquido }
  })
}

export function computeHistoricoFinanceiro(
  reservas: ReservaRow[],
  despesas: DespesaRow[],
  imoveis: ImoveiRow[],
  n = 6
) {
  const numImoveis = imoveis.length || 1
  return getLastNMonths(n).map(({ key, label }) => {
    const monthRes = reservas.filter((r) => r.checkin.startsWith(key) && r.status !== 'cancelada' && r.tipo !== 'bloqueio')
    const bruto = monthRes.reduce((s, r) => s + r.valor, 0)
    const totalDesp = despesas.filter((d) => d.data.startsWith(key)).reduce((s, d) => s + d.valor, 0)
    const liquido = Math.max(0, bruto - totalDesp)

    const [year, month] = key.split('-').map(Number)
    const daysInMonth = new Date(year, month, 0).getDate()
    const totalNights = numImoveis * daysInMonth

    const nightsBooked = monthRes.reduce((s, r) => {
      const start = r.checkin > `${key}-01` ? r.checkin : `${key}-01`
      const end = r.checkout < `${key}-${daysInMonth}` ? r.checkout : `${key}-${daysInMonth}`
      return s + Math.max(0, diffDays(start, end))
    }, 0)

    const occupancy = totalNights > 0 ? Math.round((nightsBooked / totalNights) * 100) : 0
    const adr = nightsBooked > 0 ? Math.round(bruto / nightsBooked) : 0
    const revpar = Math.round(adr * (occupancy / 100))

    return { mes: label, mesKey: key, bruto, liquido, adr, occupancy, revpar }
  })
}

export function computeImovelMetricas(
  imovelId: string,
  reservas: ReservaRow[],
  despesas: DespesaRow[],
  n = 6
) {
  const todayStr = today()
  const nMonths = getLastNMonths(n)
  const firstKey = nMonths[0].key

  const imRes = reservas.filter((r) => r.imovelId === imovelId && r.status !== 'cancelada' && r.tipo !== 'bloqueio')
  const recentRes = imRes.filter((r) => r.checkin >= firstKey)

  const totalNightsBooked = recentRes.reduce((s, r) => {
    return s + Math.max(0, diffDays(r.checkin, r.checkout))
  }, 0)

  const totalRevenue = recentRes.reduce((s, r) => s + r.valor, 0)

  // Approximate 30 days for occupancy
  const adr = totalNightsBooked > 0 ? Math.round(totalRevenue / totalNightsBooked) : 0

  // Current month occupancy
  const currKey = todayStr.slice(0, 7)
  const [yr, mo] = currKey.split('-').map(Number)
  const daysInMonth = new Date(yr, mo, 0).getDate()
  const currMonthRes = imRes.filter((r) => r.checkin.startsWith(currKey))
  const currNights = currMonthRes.reduce((s, r) => s + Math.max(0, diffDays(r.checkin, r.checkout)), 0)
  const occupancy = Math.round((currNights / daysInMonth) * 100)
  const revpar = Math.round(adr * (occupancy / 100))

  const totalDesp = despesas
    .filter((d) => d.imovelId === imovelId && d.data >= firstKey)
    .reduce((s, d) => s + d.valor, 0)

  const receitaLiquida = Math.max(0, totalRevenue - totalDesp)

  // Spark data: 6 months
  const sparkRevenue = nMonths.map(({ key }) => ({
    v: imRes.filter((r) => r.checkin.startsWith(key)).reduce((s, r) => s + r.valor, 0),
  }))

  const sparkOccupancy = nMonths.map(({ key }) => {
    const [y, m] = key.split('-').map(Number)
    const dim = new Date(y, m, 0).getDate()
    const nights = imRes
      .filter((r) => r.checkin.startsWith(key))
      .reduce((s, r) => s + Math.max(0, diffDays(r.checkin, r.checkout)), 0)
    return { v: dim > 0 ? Math.round((nights / dim) * 100) : 0 }
  })

  // Tendência: compare last 2 months
  const last2 = nMonths.slice(-2)
  const prevBruto = imRes.filter((r) => r.checkin.startsWith(last2[0].key)).reduce((s, r) => s + r.valor, 0)
  const currBruto = imRes.filter((r) => r.checkin.startsWith(last2[1].key)).reduce((s, r) => s + r.valor, 0)
  const tendencia = currBruto > prevBruto ? 'up' : currBruto < prevBruto ? 'down' : 'neutral'

  return {
    adr,
    occupancy,
    revpar,
    receitaBruta: totalRevenue,
    receitaLiquida,
    reservasMes: currMonthRes.length,
    leadTime: 7,
    tendencia: tendencia as 'up' | 'down' | 'neutral',
    sparkRevenue,
    sparkOccupancy,
  }
}

export function computeBreakdownImoveis(imoveis: ImoveiRow[], reservas: ReservaRow[], despesas: DespesaRow[], n = 6) {
  const firstKey = getLastNMonths(n)[0].key
  return imoveis.map((im) => {
    const bruto = reservas
      .filter((r) => r.imovelId === im.id && r.status !== 'cancelada' && r.checkin >= firstKey)
      .reduce((s, r) => s + r.valor, 0)
    const desp = despesas
      .filter((d) => d.imovelId === im.id && d.data >= firstKey)
      .reduce((s, d) => s + d.valor, 0)
    return { nome: im.nome, bruto, despesas: desp, liquido: Math.max(0, bruto - desp) }
  }).sort((a, b) => b.bruto - a.bruto)
}

/* ─── CRUD helpers ──────────────────────────────────────────── */

export async function createProprietario(data: {
  nome: string
  email: string
  telefone?: string
  taxa_gestora: number
  conta_bancaria?: string
  /** Senha em texto puro — é hasheada aqui, nunca gravada como veio. */
  senha?: string
}): Promise<string> {
  const { senha, ...campos } = data
  const payload: Record<string, unknown> = { ...campos }
  if (senha?.trim()) payload.senha = await bcrypt.hash(senha.trim(), 12)

  const { data: result, error } = await supabase.from('proprietarios').insert(payload).select('id').single()
  if (error) throw error
  invalidateCache('proprietarios', 'imoveis')
  return result.id as string
}

/**
 * Define a senha de um proprietário (reset pela gestora — não pede a senha
 * antiga, ao contrário de updateAdminSenha).
 *
 * Existe porque a interface NUNCA permitiu definir a senha de um
 * proprietário: `createProprietario` e `updateProprietario` não tinham o
 * campo. O único caminho era editar a tabela no Supabase à mão — e escrever
 * a senha em texto puro ali faz o `bcrypt.compare` do login devolver sempre
 * false, com a mensagem enganosa "email ou senha incorretos".
 */
export async function updateProprietarioSenha(id: string, novaSenha: string): Promise<void> {
  const limpa = novaSenha.trim()
  if (limpa.length < 8) throw new Error('A senha deve ter pelo menos 8 caracteres.')
  const hash = await bcrypt.hash(limpa, 12)
  const { error } = await supabase.from('proprietarios').update({ senha: hash }).eq('id', id)
  if (error) throw error
}

/** True se a coluna `senha` guarda um hash bcrypt utilizável. */
export function isSenhaUtilizavel(valor: unknown): boolean {
  return typeof valor === 'string' && /^\$2[aby]\$\d{2}\$.{53}$/.test(valor)
}

export async function updateProprietario(id: string, data: {
  nome?: string
  email?: string
  telefone?: string
  taxa_gestora?: number
  conta_bancaria?: string
}) {
  const { error } = await supabase.from('proprietarios').update(data).eq('id', id)
  if (error) throw error
  invalidateCache('proprietarios')
}

export async function updateTarefaStatus(id: string, status: 'pendente' | 'feita') {
  const { error } = await supabase.from('tarefas').update({ status }).eq('id', id)
  if (error) throw error
  invalidateCache('tarefas')
}

export async function insertTarefa(payload: {
  nome: string
  responsavel: string
  data: string
  categoria: string
  imovel_id?: string | null
  reserva_id?: string | null
  proprietario_id?: string | null
}): Promise<void> {
  const { error } = await supabase.from('tarefas').insert([payload])
  if (error) throw error
  invalidateCache('tarefas')
}

export async function deleteTarefa(id: string): Promise<void> {
  const { error } = await supabase.from('tarefas').delete().eq('id', id)
  if (error) throw error
  invalidateCache('tarefas')
}

export async function fetchProprietarioTarefaTemplates() {
  const { data, error } = await supabase
    .from('proprietario_tarefa_templates')
    .select('*')
    .order('ordem')
  if (error) throw error
  return (data ?? []).map((t) => ({
    id: t.id as string,
    nome: t.nome as string,
    responsavel: (t.responsavel ?? '') as string,
    ativo: t.ativo as boolean,
    ordem: t.ordem as number,
  }))
}

export type ProprietarioTarefaTemplate = Awaited<ReturnType<typeof fetchProprietarioTarefaTemplates>>[number]

export async function insertProprietarioTarefaTemplate(payload: { nome: string; responsavel: string; ordem?: number }): Promise<void> {
  const { error } = await supabase.from('proprietario_tarefa_templates').insert([{ ...payload, ativo: true }])
  if (error) throw error
}

export async function updateProprietarioTarefaTemplate(id: string, payload: Partial<{ nome: string; responsavel: string; ativo: boolean }>): Promise<void> {
  const { error } = await supabase.from('proprietario_tarefa_templates').update(payload).eq('id', id)
  if (error) throw error
}

export async function deleteProprietarioTarefaTemplate(id: string): Promise<void> {
  const { error } = await supabase.from('proprietario_tarefa_templates').delete().eq('id', id)
  if (error) throw error
}

export async function updateReservaStatus(
  id: string,
  status: 'confirmada' | 'em_andamento' | 'pendente' | 'concluida' | 'cancelada'
): Promise<void> {
  const { error } = await supabase.from('reservas').update({ status }).eq('id', id)
  if (error) throw error
  invalidateCache('reservas')
}

export async function deleteReserva(id: string): Promise<void> {
  const { error } = await supabase.from('reservas').delete().eq('id', id)
  if (error) throw error
  invalidateCache('reservas')
}

export async function updateReserva(id: string, payload: {
  imovel_id?: string
  hospede?: string
  checkin?: string
  checkout?: string
  valor?: number
  plataforma?: string
  status?: string
  pagamento?: string
  stay_code?: string | null
  codigo_confirmacao?: string | null
  num_adultos?: number | null
  num_criancas?: number
  comissao?: number | null
  hospede_telefone?: string | null
  hospede_email?: string | null
}): Promise<void> {
  const { error } = await supabase.from('reservas').update(payload).eq('id', id)
  if (error) throw error
  invalidateCache('reservas')
}

/* ─── Modo Watch ────────────────────────────────────────────── */

export async function fetchWatchConcorrentes(imovelId: string) {
  const { data, error } = await supabase
    .from('watch_concorrentes')
    .select('*')
    .eq('imovel_id', imovelId)
    .eq('ativo', true)
    .order('created_at')
  if (error) throw error
  return (data ?? []).map((c) => ({
    id:          c.id          as string,
    imovelId:    c.imovel_id   as string,
    listingId:   c.listing_id  as string,
    plataforma:  c.plataforma  as 'Airbnb' | 'Booking',
    url:         c.url         as string,
    nome:        c.nome        as string | null,
    thumbnail:   c.thumbnail   as string | null,
    ativo:       c.ativo       as boolean,
    createdAt:   c.created_at  as string,
  }))
}

export type WatchConcorrenteRow = Awaited<ReturnType<typeof fetchWatchConcorrentes>>[number]

export async function fetchWatchSnapshots(imovelId: string, days = 30) {
  const since = addDays(today(), -days)
  const { data, error } = await supabase
    .from('watch_snapshots')
    .select('*, watch_concorrentes(listing_id, plataforma, nome, thumbnail)')
    .eq('imovel_id', imovelId)
    .gte('scraped_at', since)
    .order('scraped_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map((s) => ({
    id:            s.id             as string,
    concorrenteId: s.concorrente_id as string,
    imovelId:      s.imovel_id      as string,
    scrapedAt:     s.scraped_at     as string,
    adr:           s.adr            as number | null,
    ocupacao:      s.ocupacao       as number | null,
    rating:        s.rating         as number | null,
    reviewCount:   s.review_count   as number | null,
    noitesOcupadas: s.noites_ocupadas as number | null,
    precoMinimo:   s.preco_minimo   as number | null,
    precoMaximo:   s.preco_maximo   as number | null,
    scrapeStatus:  s.scrape_status  as 'ok' | 'error' | 'partial',
    errorMessage:  s.error_message  as string | null,
    concorrente:   s.watch_concorrentes as any,
  }))
}

export type WatchSnapshotRow = Awaited<ReturnType<typeof fetchWatchSnapshots>>[number]

export async function insertWatchConcorrente(payload: {
  imovel_id: string
  listing_id: string
  plataforma: 'Airbnb' | 'Booking'
  url: string
}): Promise<void> {
  const { count, error: countErr } = await supabase
    .from('watch_concorrentes')
    .select('id', { count: 'exact', head: true })
    .eq('imovel_id', payload.imovel_id)
    .eq('ativo', true)
  if (countErr) throw countErr
  if ((count ?? 0) >= 5) throw new Error('Limite de 5 concorrentes atingido.')
  const { error } = await supabase.from('watch_concorrentes').insert([payload])
  if (error) throw error
}

export async function removeWatchConcorrente(id: string): Promise<void> {
  const { error } = await supabase
    .from('watch_concorrentes')
    .update({ ativo: false })
    .eq('id', id)
  if (error) throw error
}

export function computeWatchComparativo(
  own: { adr: number; occupancy: number },
  snapshots: WatchSnapshotRow[],
  concorrentes: WatchConcorrenteRow[],
) {
  const latestByConc = new Map<string, WatchSnapshotRow>()
  for (const s of snapshots) {
    if (!latestByConc.has(s.concorrenteId)) latestByConc.set(s.concorrenteId, s)
  }

  const actives = concorrentes
    .map((c) => latestByConc.get(c.id))
    .filter(Boolean) as WatchSnapshotRow[]

  if (actives.length === 0) return null

  const withAdr  = actives.filter((s) => s.adr      != null)
  const withOcp  = actives.filter((s) => s.ocupacao  != null)
  const withRtg  = actives.filter((s) => s.rating    != null)

  const avgAdr      = withAdr.length  > 0 ? withAdr.reduce((a, s)  => a + s.adr!,     0) / withAdr.length  : null
  const avgOcupacao = withOcp.length  > 0 ? withOcp.reduce((a, s)  => a + s.ocupacao!, 0) / withOcp.length  : null
  const avgRating   = withRtg.length  > 0 ? withRtg.reduce((a, s)  => a + s.rating!,   0) / withRtg.length  : null

  return {
    own,
    competitors: { avgAdr, avgOcupacao, avgRating, count: actives.length },
    adrDelta:      avgAdr      != null ? own.adr      - avgAdr      : null,
    ocupacaoDelta: avgOcupacao != null ? own.occupancy - avgOcupacao : null,
  }
}

/* ─── Watch Calendar Days ───────────────────────────────────
   Per-day availability + price for each competitor.
   Used for mini-calendar heatmap and occupancy visualisation.
─────────────────────────────────────────────────────────────── */
export async function fetchWatchCalendarDays(
  imovelId: string,
  fromDate?: string,
  toDate?: string,
) {
  const from = fromDate ?? today()
  // Default: next 65 days
  const fallbackTo = (() => {
    const d = new Date(from + 'T12:00:00')
    d.setDate(d.getDate() + 65)
    return d.toISOString().slice(0, 10)
  })()
  const to = toDate ?? fallbackTo

  const { data, error } = await supabase
    .from('watch_calendar_days')
    .select('*')
    .eq('imovel_id', imovelId)
    .gte('date', from)
    .lte('date', to)
    .order('date', { ascending: true })

  if (error) throw error

  return (data ?? []).map((d: any) => ({
    id:            d.id            as string,
    concorrenteId: d.concorrente_id as string,
    imovelId:      d.imovel_id     as string,
    date:          d.date          as string,
    available:     d.available     as boolean,
    price:         d.price         as number | null,
    updatedAt:     d.updated_at    as string,
  }))
}

export type WatchCalendarDayRow = Awaited<ReturnType<typeof fetchWatchCalendarDays>>[number]
