import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { normaliseApifyResult, parseApifyCalendar } from '@/lib/watch-utils'

const APIFY_TOKEN   = process.env.APIFY_TOKEN ?? ''
const CRON_SECRET   = process.env.CRON_SECRET ?? ''
const WAIT_SECS     = 180
const BATCH_SIZE    = 5
const BATCH_STAGGER = 3000

/*
 * Actor strategy (researched April 2026):
 *
 * PRIMARY — curious_coder~airbnb-scraper
 *   FREE · 99.98% success (10,590/10,592 in last 30d) · returns day-level
 *   calendar with availability + pricing · accepts long-format listing IDs.
 *   Simple input: { startUrls: [{ url }] }
 *
 * FALLBACK — agenscrape~airbnb-availability-calendar
 *   Purpose-built calendar actor · 97.5% success · pay-per-date ($0.003/day)
 *   Dedicated input: { listingUrl, startDate, endDate }
 *   Used only if primary returns empty dataset.
 *
 * DISCARDED actors:
 *   tri_angle / dtrungtin — same actor (GsNzxEKzE2vQ5d9HN), does NOT return
 *     per-day calendar · 14% failure rate in last 30d
 *   maxcopell — 404, actor does not exist
 */

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

/** Normalise Airbnb URL to www.airbnb.com — actors may reject localised domains */
function normaliseAirbnbUrl(url: string): string {
  return url.replace(/airbnb\.[a-z.]+\/rooms\//, 'airbnb.com/rooms/')
}

async function callApify(actorId: string, input: object): Promise<any[]> {
  const apifyUrl =
    `https://api.apify.com/v2/acts/${actorId}/run-sync-get-dataset-items` +
    `?token=${APIFY_TOKEN}&waitForFinish=${WAIT_SECS}&memory=512`

  const res = await fetch(apifyUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Apify ${actorId} HTTP ${res.status}: ${text.slice(0, 200)}`)
  }

  return (await res.json()) ?? []
}

async function scrapeListingWithCalendar(url: string): Promise<any[]> {
  const normUrl = normaliseAirbnbUrl(url)

  // ── 1. Primary: curious_coder (free, 99.98% success, returns calendar) ──
  // Input field is "urls" (not "startUrls") — confirmed from API error response
  try {
    const items = await callApify('curious_coder~airbnb-scraper', {
      urls: [{ url: normUrl }],
    })
    if (items.length > 0) return items
    // empty dataset — fall through to fallback
  } catch { /* fall through */ }

  // ── 2. Fallback: agenscrape dedicated calendar actor ──
  const today  = new Date()
  const endDay = new Date(today)
  endDay.setDate(endDay.getDate() + 90)
  const fmt = (d: Date) => d.toISOString().slice(0, 10)

  const items = await callApify('agenscrape~airbnb-availability-calendar', {
    listingUrl: normUrl,
    startDate:  fmt(today),
    endDate:    fmt(endDay),
  })
  return items
}

/* ── POST /api/watch/scrape ─────────────────────────────────
   Called by Vercel Cron (2x daily) or admin "Sincronizar" button.
   Authorization: Bearer {CRON_SECRET}
   Body (optional): { imovelId?: string }
   maxDuration: 300s (configured in vercel.json)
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

  // Skip guard: only skip competitors that were SUCCESSFULLY scraped today
  // (errors are always retried)
  const todayStr = new Date().toISOString().slice(0, 10)
  const { data: todayOkSnaps } = await supabase
    .from('watch_snapshots')
    .select('concorrente_id')
    .in('concorrente_id', concorrentes.map((c) => c.id))
    .eq('scraped_at', todayStr)
    .eq('scrape_status', 'ok')  // only skip successful ones

  const alreadyScraped = new Set((todayOkSnaps ?? []).map((s: any) => s.concorrente_id))
  const toScrape = concorrentes.filter((c) => !alreadyScraped.has(c.id))

  const errors: string[] = []
  let scraped = 0

  // Process in batches
  for (let i = 0; i < toScrape.length; i += BATCH_SIZE) {
    const batch = toScrape.slice(i, i + BATCH_SIZE)

    await Promise.all(batch.map(async (c) => {
      try {
        const items = await scrapeListingWithCalendar(c.url)
        const raw = items?.[0]
        if (!raw) throw new Error('Todos os actors retornaram dataset vazio')

        const listing = normaliseApifyResult(raw)
        const metrics = parseApifyCalendar(listing.calendar, 60)

        // Upsert snapshot
        const { error: upsertErr } = await supabase
          .from('watch_snapshots')
          .upsert({
            concorrente_id:  c.id,
            imovel_id:       c.imovel_id,
            scraped_at:      todayStr,
            adr:             metrics.adr,
            ocupacao:        metrics.ocupacao,
            rating:          listing.rating,
            review_count:    listing.reviewCount,
            noites_ocupadas: metrics.noitesOcupadas,
            preco_minimo:    metrics.precoMinimo,
            preco_maximo:    metrics.precoMaximo,
            raw_payload:     raw,
            scrape_status:   'ok',
            error_message:   null,
          }, { onConflict: 'concorrente_id,scraped_at' })

        if (upsertErr) throw upsertErr

        // Store per-day calendar data (upsert — keeps latest state per date)
        if (listing.calendar.length > 0) {
          const calendarRows = listing.calendar
            .filter((d) => d.date)
            .map((d) => ({
              concorrente_id: c.id,
              imovel_id:      c.imovel_id,
              date:           d.date,
              available:      d.available,
              price:          d.price?.amount ?? null,
              updated_at:     new Date().toISOString(),
            }))

          // Upsert in chunks to avoid hitting Supabase row limits
          const CHUNK = 50
          for (let j = 0; j < calendarRows.length; j += CHUNK) {
            await supabase
              .from('watch_calendar_days')
              .upsert(calendarRows.slice(j, j + CHUNK), { onConflict: 'concorrente_id,date' })
          }
        }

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

        // Write error snapshot so UI shows last-attempted status + reason
        await supabase.from('watch_snapshots').upsert({
          concorrente_id: c.id,
          imovel_id:      c.imovel_id,
          scraped_at:     todayStr,
          scrape_status:  'error',
          error_message:  msg,
        }, { onConflict: 'concorrente_id,scraped_at' })
      }
    }))

    // Stagger between batches
    if (i + BATCH_SIZE < toScrape.length) await sleep(BATCH_STAGGER)
  }

  return NextResponse.json({ scraped, errors, total: toScrape.length })
}
