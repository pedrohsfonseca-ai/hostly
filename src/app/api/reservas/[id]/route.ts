import { NextRequest, NextResponse } from 'next/server'
import { updateReservaStatus, deleteBloqueio, deleteReserva } from '@/lib/queries'

const VALID_STATUSES = ['confirmada', 'em_andamento', 'pendente', 'concluida', 'cancelada'] as const
type ReservaStatus = typeof VALID_STATUSES[number]

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  let body: { status?: string } = {}
  try { body = await req.json() } catch { /* empty body */ }

  if (!body.status || !VALID_STATUSES.includes(body.status as ReservaStatus)) {
    return NextResponse.json({ ok: false, error: 'Status inválido ou ausente' }, { status: 400 })
  }

  try {
    await updateReservaStatus(id, body.status as ReservaStatus)
    return NextResponse.json({ ok: true })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro desconhecido'
    return NextResponse.json({ ok: false, error: msg }, { status: 500 })
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const url = new URL(req.url)
  const bloqueioOnly = url.searchParams.get('bloqueio') === '1'
  try {
    if (bloqueioOnly) {
      await deleteBloqueio(id)
    } else {
      await deleteReserva(id)
    }
    return NextResponse.json({ ok: true })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro desconhecido'
    return NextResponse.json({ ok: false, error: msg }, { status: 500 })
  }
}
