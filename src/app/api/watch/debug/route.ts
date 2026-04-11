import { NextRequest, NextResponse } from 'next/server'

const APIFY_TOKEN = process.env.APIFY_TOKEN ?? ''
const CRON_SECRET = process.env.CRON_SECRET ?? ''
const WAIT_SECS   = 120

function isoDate(offsetDays = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return d.toISOString().slice(0, 10)
}

function normaliseUrl(url: string) {
  return url.replace(/airbnb\.[a-z.]+\/rooms\//, 'airbnb.com/rooms/')
}

async function callApify(actorId: string, input: object) {
  const res = await fetch(
    `https://api.apify.com/v2/acts/${actorId}/run-sync-get-dataset-items` +
    `?token=${APIFY_TOKEN}&waitForFinish=${WAIT_SECS}&memory=512`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) }
  )
  const text = await res.text()
  let parsed: any
  try { parsed = JSON.parse(text) } catch { parsed = text }
  return { status: res.status, ok: res.ok, parsed }
}

/*
 * POST /api/watch/debug
 * Body: { url: string }
 * Auth: Bearer {CRON_SECRET}
 *
 * Tests both actors and returns raw results so we can inspect field names.
 */
export async function POST(req: NextRequest) {
  const auth = req.headers.get('authorization') ?? ''
  if (!CRON_SECRET || auth !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json().catch(() => null)
  const { url } = body ?? {}
  if (!url) return NextResponse.json({ error: 'url required' }, { status: 400 })

  const normUrl = normaliseUrl(url)
  const urlWithDates = `${normUrl}?check_in=${isoDate(14)}&check_out=${isoDate(21)}`

  // Run both in parallel
  const [metaRes, calRes] = await Promise.allSettled([
    callApify('curious_coder~airbnb-scraper', { urls: [urlWithDates] }),
    callApify('agenscrape~airbnb-availability-calendar', {
      listingUrl:     normUrl,
      startDate:      isoDate(0),
      endDate:        isoDate(60),
      includePricing: true,
    }),
  ])

  const metaData = metaRes.status === 'fulfilled' ? metaRes.value : null
  const calData  = calRes.status  === 'fulfilled' ? calRes.value  : null

  const metaItem  = metaData && Array.isArray(metaData.parsed) ? metaData.parsed[0] : null
  const calSample = calData  && Array.isArray(calData.parsed)  ? calData.parsed.slice(0, 3) : null

  return NextResponse.json({
    normUrl,
    curious_coder: {
      status:        metaData?.status ?? 'rejected',
      ok:            metaData?.ok ?? false,
      itemCount:     metaData && Array.isArray(metaData.parsed) ? metaData.parsed.length : null,
      firstItemKeys: metaItem ? Object.keys(metaItem) : null,
      costPerNight:  metaItem?.costPerNight ?? 'MISSING',
      title:         metaItem?.title ?? 'MISSING',
      photoUrl:      metaItem?.photos?.[0]?.url ?? 'MISSING',
      starRating:    metaItem?.starRating ?? 'MISSING',
      reviewsCount:  metaItem?.reviewsCount ?? 'MISSING',
      error:         metaRes.status === 'rejected' ? (metaRes as PromiseRejectedResult).reason?.message : null,
    },
    agenscrape: {
      status:     calData?.status ?? 'rejected',
      ok:         calData?.ok ?? false,
      itemCount:  calData && Array.isArray(calData.parsed) ? calData.parsed.length : null,
      sampleKeys: calSample?.[0] ? Object.keys(calSample[0]) : null,
      sample3:    calSample,
      rawError:   calData && !calData.ok ? calData.parsed : null,
      error:      calRes.status === 'rejected' ? (calRes as PromiseRejectedResult).reason?.message : null,
    },
  })
}
