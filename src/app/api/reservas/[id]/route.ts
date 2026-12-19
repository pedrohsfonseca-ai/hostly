import { NextRequest, NextResponse } from 'next/server'
import { exigirUtilizador } from '@/lib/supabase-server'

const VALID_STATUSES = ['confirmada', 'em_andamento', 'pendente', 'concluida', 'cancelada'] as const
type ReservaStatus = typeof VALID_STATUSES[number]

/*
 * As consultas usam o cliente com a sessão de quem chamou: a RLS decide.
 * Admin altera e apaga qualquer reserva; proprietário só apaga bloqueios
 * dos próprios imóveis (políticas em 20261219_rls_fechar_banco.sql).
 */

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await exigirUtilizador(['admin'])
  if (auth.erro) return auth.erro

  const { id } = await params

  let body: { status?: string } = {}
  try { body = await req.json() } catch { /* empty body */ }

  if (!body.status || !VALID_STATUSES.includes(body.status as ReservaStatus)) {
    return NextResponse.json({ ok: false, error: 'Status inválido ou ausente' }, { status: 400 })
  }

  const { error } = await auth.supabase
    .from('reservas')
    .update({ status: body.status as ReservaStatus })
    .eq('id', id)

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const url = new URL(req.url)
  const bloqueioOnly = url.searchParams.get('bloqueio') === '1'

  // Proprietário só pode apagar bloqueios (uso próprio); reserva real é só admin.
  const auth = await exigirUtilizador(bloqueioOnly ? ['admin', 'proprietario'] : ['admin'])
  if (auth.erro) return auth.erro

  const { id } = await params

  let query = auth.supabase.from('reservas').delete().eq('id', id)
  if (bloqueioOnly) query = query.eq('tipo', 'bloqueio') // nunca apaga reserva real

  const { error } = await query
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
