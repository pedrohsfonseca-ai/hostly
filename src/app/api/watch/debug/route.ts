import { NextRequest, NextResponse } from 'next/server'

const APIFY_TOKEN = process.env.APIFY_TOKEN ?? ''
const CRON_SECRET = process.env.CRON_SECRET ?? ''

/*
 * POST /api/watch/debug
 * Body: { url: string }
 * Auth: Bearer {CRON_SECRET}
 *
 * Calls curious_coder~airbnb-scraper and returns the raw Apify
 * response so we can inspect the exact field names and structure.
 * ONLY FOR DEBUGGING — remove after normalisation is confirmed.
 */
export async function POST(req: NextRequest) {
  const auth = req.headers.get('authorization') ?? ''
  if (!CRON_SECRET || auth !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json().catch(() => null)
  const { url } = body ?? {}
  if (!url) return NextResponse.json({ error: 'url required' }, { status: 400 })

  const normUrl = url.replace(/airbnb\.[a-z.]+\/rooms\//, 'airbnb.com/rooms/')

  const apifyUrl =
    `https://api.apify.com/v2/acts/curious_coder~airbnb-scraper/run-sync-get-dataset-items` +
    `?token=${APIFY_TOKEN}&waitForFinish=180&memory=512`

  try {
    const res = await fetch(apifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ startUrls: [{ url: normUrl }] }),
    })

    const text = await res.text()
    let parsed: any
    try { parsed = JSON.parse(text) } catch { parsed = text }

    return NextResponse.json({
      status:    res.status,
      ok:        res.ok,
      itemCount: Array.isArray(parsed) ? parsed.length : null,
      // Top-level keys of the first item — tells us the field names
      firstItemKeys: Array.isArray(parsed) && parsed[0]
        ? Object.keys(parsed[0])
        : null,
      // Full first item so we can see the structure
      firstItem: Array.isArray(parsed) ? parsed[0] ?? null : parsed,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message }, { status: 500 })
  }
}
