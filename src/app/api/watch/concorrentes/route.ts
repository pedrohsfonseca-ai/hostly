import { NextRequest, NextResponse } from 'next/server'
import { exigirUtilizador } from '@/lib/supabase-server'
import { extractListingId } from '@/lib/watch-utils'

/* ── GET /api/watch/concorrentes?imovelId={id} ──────────────
   Returns active competitors + their latest snapshot for an imovel.
─────────────────────────────────────────────────────────────── */
export async function GET(req: NextRequest) {
  const auth = await exigirUtilizador(['admin'])
  if (auth.erro) return auth.erro
  const supabase = auth.supabase

  const imovelId = req.nextUrl.searchParams.get('imovelId')
  if (!imovelId) {
    return NextResponse.json({ error: 'imovelId is required' }, { status: 400 })
  }

  // Fetch competitors
  const { data: concorrentes, error: concErr } = await supabase
    .from('watch_concorrentes')
    .select('*')
    .eq('imovel_id', imovelId)
    .eq('ativo', true)
    .order('created_at')

  if (concErr) return NextResponse.json({ error: concErr.message }, { status: 500 })

  if (!concorrentes || concorrentes.length === 0) {
    return NextResponse.json({ concorrentes: [] })
  }

  // Fetch latest snapshot for each competitor
  const ids = concorrentes.map((c) => c.id)
  const { data: snapshots, error: snapErr } = await supabase
    .from('watch_snapshots')
    .select('*')
    .in('concorrente_id', ids)
    .order('scraped_at', { ascending: false })

  if (snapErr) return NextResponse.json({ error: snapErr.message }, { status: 500 })

  // Map latest snapshot per competitor
  const latestSnap = new Map<string, any>()
  for (const s of snapshots ?? []) {
    if (!latestSnap.has(s.concorrente_id)) latestSnap.set(s.concorrente_id, s)
  }

  // 7-day-ago snapshot for trend
  const weekAgo = new Date()
  weekAgo.setDate(weekAgo.getDate() - 7)
  const weekAgoStr = weekAgo.toISOString().slice(0, 10)

  const weekSnap = new Map<string, any>()
  for (const s of (snapshots ?? []).filter((s) => s.scraped_at <= weekAgoStr)) {
    if (!weekSnap.has(s.concorrente_id)) weekSnap.set(s.concorrente_id, s)
  }

  const result = concorrentes.map((c) => {
    const latest = latestSnap.get(c.id) ?? null
    const week   = weekSnap.get(c.id)   ?? null
    return {
      id:          c.id,
      imovelId:    c.imovel_id,
      listingId:   c.listing_id,
      plataforma:  c.plataforma,
      url:         c.url,
      nome:        c.nome,
      thumbnail:   c.thumbnail,
      createdAt:   c.created_at,
      latestSnapshot: latest ? {
        adr:          latest.adr,
        ocupacao:     latest.ocupacao,
        rating:       latest.rating,
        reviewCount:  latest.review_count,
        scrapedAt:    latest.scraped_at,
        scrapeStatus: latest.scrape_status,
        errorMessage: latest.error_message,
      } : null,
      trend: (latest && week) ? {
        adr:     latest.adr     != null && week.adr     != null ? Math.round(latest.adr     - week.adr)     : null,
        ocupacao: latest.ocupacao != null && week.ocupacao != null ? Math.round(latest.ocupacao - week.ocupacao) : null,
      } : null,
    }
  })

  return NextResponse.json({ concorrentes: result })
}

/* ── POST /api/watch/concorrentes ───────────────────────────
   Body: { imovelId: string, url: string }
   Adds a new competitor to the watch list (max 10).
─────────────────────────────────────────────────────────────── */
export async function POST(req: NextRequest) {
  const auth = await exigirUtilizador(['admin'])
  if (auth.erro) return auth.erro
  const supabase = auth.supabase

  const body = await req.json().catch(() => null)
  const { imovelId, url } = body ?? {}

  if (!imovelId || !url) {
    return NextResponse.json({ error: 'imovelId e url são obrigatórios' }, { status: 400 })
  }

  const ref = extractListingId(url)
  if (!ref) {
    return NextResponse.json({ error: 'URL não reconhecida. Use um link do Airbnb ou Booking.com' }, { status: 422 })
  }

  // Check max-10 cap
  const { count, error: countErr } = await supabase
    .from('watch_concorrentes')
    .select('id', { count: 'exact', head: true })
    .eq('imovel_id', imovelId)
    .eq('ativo', true)

  if (countErr) return NextResponse.json({ error: countErr.message }, { status: 500 })
  if ((count ?? 0) >= 5) {
    return NextResponse.json({ error: 'Limite de 5 concorrentes atingido.' }, { status: 409 })
  }

  // Insert (unique constraint handles duplicates)
  const { data, error } = await supabase
    .from('watch_concorrentes')
    .insert([{
      imovel_id:  imovelId,
      listing_id: ref.listingId,
      plataforma: ref.plataforma,
      url:        url.trim(),
    }])
    .select()
    .single()

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json({ error: 'Este concorrente já está na sua watch list.' }, { status: 409 })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ concorrente: data }, { status: 201 })
}

/* ── DELETE /api/watch/concorrentes?id={concorrenteId} ──────
   Soft-deletes a competitor (sets ativo = false).
─────────────────────────────────────────────────────────────── */
export async function DELETE(req: NextRequest) {
  const auth = await exigirUtilizador(['admin'])
  if (auth.erro) return auth.erro
  const supabase = auth.supabase

  const id = req.nextUrl.searchParams.get('id')
  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 })
  }

  const { error } = await supabase
    .from('watch_concorrentes')
    .update({ ativo: false })
    .eq('id', id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}

/* ── PATCH /api/watch/concorrentes?id={concorrenteId} ───────
   Marca prédio, bairro e quartos do anúncio (receita por prédio e
   filtro de tipologia do comp set). Body: { predio?, bairro?, quartos? }
─────────────────────────────────────────────────────────────── */
export async function PATCH(req: NextRequest) {
  const auth = await exigirUtilizador(['admin'])
  if (auth.erro) return auth.erro

  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })

  const body = await req.json().catch(() => ({}))
  const campos: Record<string, string | number | null> = {}
  for (const k of ['predio', 'bairro'] as const) {
    if (k in body) campos[k] = typeof body[k] === 'string' && body[k].trim() ? body[k].trim().slice(0, 120) : null
  }
  if ('quartos' in body) {
    const q = Number(body.quartos)
    campos.quartos = Number.isInteger(q) && q >= 0 && q <= 20 ? q : null
  }
  if (Object.keys(campos).length === 0) return NextResponse.json({ error: 'nada para atualizar' }, { status: 400 })

  const { data, error } = await auth.supabase.from('watch_concorrentes').update(campos).eq('id', id).select('id, predio, bairro, quartos').single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ concorrente: data })
}
