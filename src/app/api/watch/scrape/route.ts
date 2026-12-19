import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseAdminClient } from '@/lib/supabase-admin'
import { normaliseApifyResult, parseApifyCalendar } from '@/lib/watch-utils'

const APIFY_TOKEN = process.env.APIFY_TOKEN ?? ''
const WAIT_SECS     = 180
const BATCH_SIZE    = 5
const BATCH_STAGGER = 3000
// Horizonte do calendário: o motor de preço propõe tarifas para 90 dias.
const HORIZONTE_DIAS = Number(process.env.WATCH_HORIZONTE_DIAS ?? 90)

/*
 * Actor strategy (confirmed from debug run April 2026):
 *
 * Step 1 — curious_coder~airbnb-scraper  (FREE)
 *   Input:  { urls: ["https://airbnb.com/rooms/ID?check_in=X&check_out=Y"] }
 *   Fields: id · title · photos[0].url · starRating · reviewsCount · costPerNight
 *   NOTE:   no calendar — costPerNight only comes back with check_in/check_out params
 *
 * Step 2 — agenscrape~airbnb-availability-calendar  ($0.003/day availability
 *           + optional $0.01/day pricing enrichment)
 *   Input:  { listingUrl, startDate, endDate, includePricing: true }
 *   Fields: date · available · bookable · basePrice (if includePricing)
 *   Used to build the per-day calendar heatmap and compute occupancy.
 *
 * Both run in parallel. Results are merged before normalisation.
 */

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

function isoDate(offsetDays = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return d.toISOString().slice(0, 10)
}

/** Normalise Airbnb URL to www.airbnb.com (actors reject localised domains) */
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

/**
 * Scrape a listing: metadata via curious_coder, calendar via agenscrape.
 * Runs both actors in parallel and merges results into a single item.
 */
async function scrapeListingWithCalendar(rawUrl: string): Promise<any> {
  const normUrl = normaliseAirbnbUrl(rawUrl)

  // Add dates to URL so curious_coder returns costPerNight
  const checkIn  = isoDate(14)
  const checkOut = isoDate(21)
  const urlWithDates = `${normUrl}?check_in=${checkIn}&check_out=${checkOut}`

  const calendarStart = isoDate(0)
  const calendarEnd   = isoDate(HORIZONTE_DIAS)

  // Run both in parallel
  const [metaResult, calResult] = await Promise.allSettled([
    callApify('curious_coder~airbnb-scraper', {
      urls: [urlWithDates],
    }),
    callApify('agenscrape~airbnb-availability-calendar', {
      listingUrl:     normUrl,
      startDate:      calendarStart,
      endDate:        calendarEnd,
      includePricing: true,   // base price per day (~$0.013/day total)
    }),
  ])

  const meta     = metaResult.status === 'fulfilled' ? (metaResult.value?.[0] ?? null) : null
  const calItems = calResult.status  === 'fulfilled' ?  calResult.value                : []

  if (!meta && calItems.length === 0) {
    const metaErr = metaResult.status === 'rejected' ? metaResult.reason?.message : 'empty'
    const calErr  = calResult.status  === 'rejected' ? calResult.reason?.message  : 'empty'
    throw new Error(`Both actors failed. curious_coder: ${metaErr} | agenscrape: ${calErr}`)
  }

  // Inject the agenscrape calendar array into the meta item
  const merged = meta ?? {}
  merged._agenscrapeCalendar = calItems
  // If curious_coder returned costPerNight, also inject for ADR fallback
  // (already in meta as costPerNight)

  return merged
}

/* ── POST /api/watch/scrape ─────────────────────────────────
   Called by Vercel Cron (2x daily) or "Sincronizar" button.
   Authorization: Bearer {CRON_SECRET}
   Body (optional): { imovelId?: string }
   maxDuration: 300s (vercel.json)
─────────────────────────────────────────────────────────────── */
export async function GET(req: NextRequest) {
  // Vercel Cron chama com GET. Mesmo segredo, sem corpo.
  return executar(req, undefined)
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  return executar(req, body?.imovelId)
}

async function executar(req: NextRequest, imovelId: string | undefined) {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) {
    console.error('[Scrape] CRON_SECRET not configured — endpoint disabled')
    return NextResponse.json({ error: 'CRON_SECRET not configured' }, { status: 503 })
  }
  const auth = req.headers.get('authorization') ?? ''
  if (auth !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!APIFY_TOKEN) {
    return NextResponse.json({ error: 'APIFY_TOKEN not configured' }, { status: 503 })
  }

  // Chamado por cron, sem sessão: usa service_role (já protegido pelo CRON_SECRET acima).
  const supabase = createSupabaseAdminClient()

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

  // Skip guard: only skip if scraped successfully today WITH real data
  // (adr IS NOT NULL = we actually got calendar data, not just metadata)
  const todayStr = new Date().toISOString().slice(0, 10)
  const { data: todayOkSnaps } = await supabase
    .from('watch_snapshots')
    .select('concorrente_id')
    .in('concorrente_id', concorrentes.map((c) => c.id))
    .eq('scraped_at', todayStr)
    .eq('scrape_status', 'ok')
    .not('adr', 'is', null)   // only skip if we actually got useful data

  const alreadyScraped = new Set((todayOkSnaps ?? []).map((s: any) => s.concorrente_id))
  const toScrape = concorrentes.filter((c) => !alreadyScraped.has(c.id))

  const errors: string[] = []
  let scraped = 0

  // O mesmo anúncio pode estar no comp set de vários imóveis: raspa uma vez só.
  const grupos = new Map<string, typeof toScrape>()
  for (const c of toScrape) {
    const chave = `${c.plataforma}|${c.listing_id}`
    grupos.set(chave, [...(grupos.get(chave) ?? []), c])
  }
  const unicos = [...grupos.values()]

  for (let i = 0; i < unicos.length; i += BATCH_SIZE) {
    const batch = unicos.slice(i, i + BATCH_SIZE)

    await Promise.all(batch.map(async (grupo) => {
      let raw: unknown
      try {
        raw = await scrapeListingWithCalendar(grupo[0].url)
      } catch (err) {
        raw = err instanceof Error ? err : new Error(String(err))
      }
      for (const c of grupo) {
      try {
        if (raw instanceof Error) throw raw
        const listing = normaliseApifyResult(raw as Parameters<typeof normaliseApifyResult>[0])
        const metrics = parseApifyCalendar(listing.calendar, HORIZONTE_DIAS)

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

        // Store per-day calendar data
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

          const CHUNK = 50
          for (let j = 0; j < calendarRows.length; j += CHUNK) {
            await supabase
              .from('watch_calendar_days')
              .upsert(calendarRows.slice(j, j + CHUNK), { onConflict: 'concorrente_id,date' })
          }

          // Série histórica para o motor de preço: uma linha por noite por dia de coleta.
          const historico = calendarRows.map((d) => ({
            concorrente_id: d.concorrente_id,
            imovel_id:      d.imovel_id,
            coletado_em:    todayStr,
            data:           d.date,
            disponivel:     d.available,
            preco:          d.price,
          }))
          const LOTE = 500
          for (let j = 0; j < historico.length; j += LOTE) {
            const { error: histErr } = await supabase
              .from('mercado_coletas')
              .upsert(historico.slice(j, j + LOTE), { onConflict: 'concorrente_id,coletado_em,data' })
            if (histErr) throw histErr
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

        await supabase.from('watch_snapshots').upsert({
          concorrente_id: c.id,
          imovel_id:      c.imovel_id,
          scraped_at:     todayStr,
          scrape_status:  'error',
          error_message:  msg,
        }, { onConflict: 'concorrente_id,scraped_at' })
      }
      }
    }))

    if (i + BATCH_SIZE < unicos.length) await sleep(BATCH_STAGGER)
  }

  return NextResponse.json({ scraped, errors, total: toScrape.length, anunciosUnicos: unicos.length })
}
