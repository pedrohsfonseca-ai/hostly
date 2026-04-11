import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { normaliseApifyResult, parseApifyCalendar } from '@/lib/watch-utils'

const APIFY_TOKEN   = process.env.APIFY_TOKEN ?? ''
const CRON_SECRET   = process.env.CRON_SECRET ?? ''
const AIRBNB_ACTOR  = 'dtrungtin~airbnb-scraper'
const WAIT_SECS     = 90
const BATCH_SIZE    = 10
const BATCH_STAGGER = 2000 // ms between batches

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

/* ── POST /api/watch/scrape ─────────────────────────────────
   Called by Vercel Cron (daily) or admin "Sincronizar" button.
   Authorization: Bearer {CRON_SECRET}
   Body (optional): { imovelId?: string }
─────────────────────────────────────────────────────────────── */
export async function POST(req: NextRequest) {
  // Auth check
  const auth = req.headers.get('authorization') ?? ''
  if (!CRON_SECRET || auth !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!APIFY_TOKEN) {
    return NextResponse.json({ error: 'APIFY_TOKEN not configured' }, { status: 503 })
  }

  const body = await req.json().catch(() => ({}))
  const { imovelId } = body ?? {}

  // Fetch active competitors
  let query = supabase
    .from('watch_concorrentes')
    .select('*')
    .eq('ativo', true)

  if (imovelId) query = query.eq('imovel_id', imovelId)

  const { data: concorrentes, error: fetchErr } = await query
  if (fetchErr) return NextResponse.json({ error: fetchErr.message }, { status: 500 })
  if (!concorrentes || concorrentes.length === 0) {
    return NextResponse.json({ scraped: 0, errors: [] })
  }

  // Check today's upsert guard — skip any competitor already scraped today
  const todayStr = new Date().toISOString().slice(0, 10)
  const { data: todaySnaps } = await supabase
    .from('watch_snapshots')
    .select('concorrente_id')
    .in('concorrente_id', concorrentes.map((c) => c.id))
    .eq('scraped_at', todayStr)

  const alreadyScraped = new Set((todaySnaps ?? []).map((s: any) => s.concorrente_id))
  const toScrape = concorrentes.filter((c) => !alreadyScraped.has(c.id))

  const errors: string[] = []
  let scraped = 0

  // Process in batches
  for (let i = 0; i < toScrape.length; i += BATCH_SIZE) {
    const batch = toScrape.slice(i, i + BATCH_SIZE)

    await Promise.all(batch.map(async (c) => {
      try {
        // Call Apify Airbnb scraper
        const apifyUrl =
          `https://api.apify.com/v2/acts/${AIRBNB_ACTOR}/run-sync-get-dataset-items` +
          `?token=${APIFY_TOKEN}&waitForFinish=${WAIT_SECS}&memory=256`

        const apifyRes = await fetch(apifyUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            startUrls:         [{ url: c.url }],
            maxListings:       1,
            calendarMonths:    2,
            currency:          'BRL',
            proxyConfiguration: { useApifyProxy: true },
          }),
        })

        if (!apifyRes.ok) {
          throw new Error(`Apify HTTP ${apifyRes.status}`)
        }

        const items: any[] = await apifyRes.json()
        const raw = items?.[0]
        if (!raw) throw new Error('Apify returned empty dataset')

        const listing  = normaliseApifyResult(raw)
        const metrics  = parseApifyCalendar(listing.calendar, 30)

        // Upsert snapshot
        const { error: upsertErr } = await supabase
          .from('watch_snapshots')
          .upsert({
            concorrente_id: c.id,
            imovel_id:      c.imovel_id,
            scraped_at:     todayStr,
            adr:            metrics.adr,
            ocupacao:       metrics.ocupacao,
            rating:         listing.rating,
            review_count:   listing.reviewCount,
            noites_ocupadas: metrics.noitesOcupadas,
            preco_minimo:   metrics.precoMinimo,
            preco_maximo:   metrics.precoMaximo,
            raw_payload:    raw,
            scrape_status:  'ok',
            error_message:  null,
          }, { onConflict: 'concorrente_id,scraped_at' })

        if (upsertErr) throw upsertErr

        // Enrich concorrente name/thumbnail on first scrape
        if (!c.nome || !c.thumbnail) {
          const updates: Record<string, any> = {}
          if (!c.nome      && listing.nome)      updates.nome      = listing.nome
          if (!c.thumbnail && listing.thumbnail) updates.thumbnail = listing.thumbnail
          if (Object.keys(updates).length > 0) {
            await supabase.from('watch_concorrentes').update(updates).eq('id', c.id)
          }
        }

        scraped++
      } catch (err: any) {
        const msg = `[${c.listing_id}] ${err?.message ?? 'Unknown error'}`
        errors.push(msg)

        // Write error snapshot so UI shows last-attempted date
        await supabase.from('watch_snapshots').upsert({
          concorrente_id: c.id,
          imovel_id:      c.imovel_id,
          scraped_at:     todayStr,
          scrape_status:  'error',
          error_message:  msg,
        }, { onConflict: 'concorrente_id,scraped_at' })
      }
    }))

    // Stagger between batches to avoid rate limits
    if (i + BATCH_SIZE < toScrape.length) await sleep(BATCH_STAGGER)
  }

  return NextResponse.json({ scraped, errors })
}
