import { NextRequest, NextResponse } from 'next/server'
import { exigirUtilizador } from '@/lib/supabase-server'

/**
 * POST /api/watch/sync
 * Trigger manual do "Sincronizar" a partir do painel admin.
 * Exige sessão de admin; não requer CRON_SECRET — apenas delega para /api/watch/scrape
 * usando o URL correcto em qualquer ambiente (local/Vercel/preview).
 *
 * Body: { imovelId: string }
 */
export async function POST(req: NextRequest) {
  // Dispara scraping pago (Apify): só admin autenticado.
  const auth = await exigirUtilizador(['admin'])
  if (auth.erro) return auth.erro

  const body = await req.json().catch(() => ({}))
  const { imovelId } = body ?? {}

  if (!imovelId) {
    return NextResponse.json({ error: 'imovelId é obrigatório' }, { status: 400 })
  }

  if (!process.env.APIFY_TOKEN) {
    return NextResponse.json({ error: 'APIFY_TOKEN não configurado — contacte o administrador' }, { status: 503 })
  }

  // Resolve base URL: Vercel injeta VERCEL_URL automaticamente em deploy
  const baseUrl = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000')

  const cronSecret = process.env.CRON_SECRET ?? ''

  const res = await fetch(`${baseUrl}/api/watch/scrape`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${cronSecret}`,
    },
    body: JSON.stringify({ imovelId }),
  })

  const data = await res.json().catch(() => ({}))
  return NextResponse.json(data, { status: res.ok ? 200 : res.status })
}
