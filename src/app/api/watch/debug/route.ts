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

  // Try multiple input shapes — actor may expect plain strings or objects
  const inputs = [
    { label: 'urls_strings',  body: { urls: [normUrl] } },
    { label: 'urls_objects',  body: { urls: [{ url: normUrl }] } },
    { label: 'startUrls',     body: { startUrls: [{ url: normUrl }] } },
  ]

  const results: Record<string, any> = {}

  for (const { label, body } of inputs) {
    try {
      const res = await fetch(apifyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const text = await res.text()
      let parsed: any
      try { parsed = JSON.parse(text) } catch { parsed = text }

      results[label] = {
        status:        res.status,
        ok:            res.ok,
        itemCount:     Array.isArray(parsed) ? parsed.length : null,
        firstItemKeys: Array.isArray(parsed) && parsed[0] ? Object.keys(parsed[0]) : null,
        firstItem:     Array.isArray(parsed) ? (parsed[0] ?? null) : parsed,
      }

      // If we got a successful result with items, stop here
      if (res.ok && Array.isArray(parsed) && parsed.length > 0) break
    } catch (err: any) {
      results[label] = { error: err?.message }
    }
  }

  return NextResponse.json({ normUrl, results })
}
