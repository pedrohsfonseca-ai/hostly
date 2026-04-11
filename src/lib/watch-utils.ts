/* ─── watch-utils.ts ─────────────────────────────────────────
   Pure utilities for the Modo Watch feature.
   No DB calls, no side effects — safe to import in both
   server (API routes) and client (React components).
─────────────────────────────────────────────────────────────── */

/* ── URL parsing ─────────────────────────────────────────── */

export type WatchPlataforma = 'Airbnb' | 'Booking'

export interface ListingRef {
  listingId: string
  plataforma: WatchPlataforma
}

/**
 * Extract listing ID and platform from an Airbnb or Booking URL.
 * Returns null if the URL is not recognised.
 *
 * Supported formats:
 *   Airbnb:  https://www.airbnb.com/rooms/12345678
 *            https://www.airbnb.com.br/rooms/12345678?...
 *   Booking: https://www.booking.com/hotel/pt/nome-do-hotel.pt-br.html
 */
export function extractListingId(url: string): ListingRef | null {
  const clean = url.trim()

  // Airbnb — numeric room ID
  const airbnbMatch = clean.match(/airbnb\.[a-z.]+\/rooms\/(\d+)/)
  if (airbnbMatch) return { listingId: airbnbMatch[1], plataforma: 'Airbnb' }

  // Booking — hotel slug (before the first dot after the path segment)
  const bookingMatch = clean.match(/booking\.com\/hotel\/[a-z]{2}\/([^./?&#]+)/)
  if (bookingMatch) return { listingId: bookingMatch[1], plataforma: 'Booking' }

  return null
}

/* ── Calendar parsing ────────────────────────────────────── */

export interface CalendarDay {
  date: string        // YYYY-MM-DD
  available: boolean
  price?: { amount: number; currency?: string }
}

export interface CalendarMetrics {
  adr: number | null
  ocupacao: number | null  // 0-100
  noitesOcupadas: number
  precoMinimo: number | null
  precoMaximo: number | null
}

/**
 * Compute occupancy and ADR from an Apify calendar array.
 * Looks at the next `windowDays` days starting from today.
 */
export function parseApifyCalendar(
  calendar: CalendarDay[],
  windowDays = 30,
): CalendarMetrics {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const cutoff = new Date(today)
  cutoff.setDate(cutoff.getDate() + windowDays)

  const todayStr  = today.toISOString().slice(0, 10)
  const cutoffStr = cutoff.toISOString().slice(0, 10)

  const window = calendar.filter((d) => d.date >= todayStr && d.date < cutoffStr)
  const occupied = window.filter((d) => !d.available)
  const withPrice = occupied.filter((d) => d.price && d.price.amount > 0)

  const noitesOcupadas = occupied.length
  const totalDays = window.length > 0 ? window.length : windowDays

  const prices = withPrice.map((d) => d.price!.amount)
  const adr = prices.length > 0
    ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length)
    : null
  const precoMinimo = prices.length > 0 ? Math.min(...prices) : null
  const precoMaximo = prices.length > 0 ? Math.max(...prices) : null
  const ocupacao = Math.round((noitesOcupadas / totalDays) * 100)

  return { adr, ocupacao, noitesOcupadas, precoMinimo, precoMaximo }
}

/* ── Apify response normalisation ────────────────────────── */

export interface NormalisedListing {
  listingId: string
  nome: string | null
  thumbnail: string | null
  rating: number | null
  reviewCount: number | null
  calendar: CalendarDay[]
}

/**
 * Map the raw Apify actor output (airbnb-scraper) to a consistent
 * internal shape. The actor output may vary slightly between versions.
 */
export function normaliseApifyResult(raw: any): NormalisedListing {
  // dtrungtin/airbnb-scraper response shape
  const id       = String(raw?.id ?? raw?.listingId ?? raw?.listing?.id ?? '')
  const nome     = raw?.name ?? raw?.title ?? raw?.listing?.name ?? null
  const photos   = raw?.photos ?? raw?.listing?.contextualPictures ?? []
  const thumbnail = photos[0]?.large ?? photos[0]?.picture ?? photos[0] ?? null
  const rating   = typeof raw?.stars === 'number' ? raw.stars
                 : typeof raw?.rating === 'number' ? raw.rating
                 : typeof raw?.avgRating === 'number' ? raw.avgRating
                 : null
  const reviewCount = typeof raw?.reviewsCount === 'number' ? raw.reviewsCount
                    : typeof raw?.numberOfGuests === 'number' ? null
                    : null

  // Calendar — the actor returns availability per date
  const rawCalendar: any[] = raw?.calendar ?? raw?.availability ?? []
  const calendar: CalendarDay[] = rawCalendar.map((d: any) => ({
    date: d.date ?? d.calendarDate ?? '',
    available: d.available ?? d.isAvailable ?? true,
    price: d.price ? { amount: d.price.amount ?? d.price.localPrice ?? 0 } : undefined,
  }))

  return { listingId: id, nome, thumbnail, rating, reviewCount, calendar }
}
