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
 * internal shape. Handles multiple actor versions and output shapes.
 *
 * Supported actors:
 *   - dtrungtin/airbnb-scraper  (legacy, still active)
 *   - maxcopell/airbnb-scraper  (newer)
 *   - tri_angle/airbnb-scraper  (alternative)
 */
export function normaliseApifyResult(raw: any): NormalisedListing {
  // ── listing ID ──────────────────────────────────────────────
  const id = String(
    raw?.id ?? raw?.listingId ?? raw?.listing?.id ?? raw?.roomId ?? ''
  )

  // ── name ────────────────────────────────────────────────────
  const nome =
    raw?.name            ??
    raw?.title           ??
    raw?.listing?.name   ??
    raw?.pdpName         ??
    null

  // ── thumbnail ───────────────────────────────────────────────
  const photos: any[] =
    raw?.photos          ??
    raw?.images          ??
    raw?.listing?.contextualPictures ??
    []
  const firstPhoto = photos[0]
  const thumbnail: string | null =
    typeof firstPhoto === 'string'    ? firstPhoto :
    firstPhoto?.large                 ? firstPhoto.large :
    firstPhoto?.picture               ? firstPhoto.picture :
    firstPhoto?.url                   ? firstPhoto.url :
    firstPhoto?.baseUrl               ? firstPhoto.baseUrl :
    raw?.primaryPhotoUrl              ?? null

  // ── rating ──────────────────────────────────────────────────
  const rating: number | null =
    typeof raw?.stars              === 'number' ? raw.stars :
    typeof raw?.rating             === 'number' ? raw.rating :
    typeof raw?.avgRating          === 'number' ? raw.avgRating :
    typeof raw?.starRating         === 'number' ? raw.starRating :
    typeof raw?.reviewScore        === 'number' ? raw.reviewScore :
    null

  // ── review count ────────────────────────────────────────────
  const reviewCount: number | null =
    typeof raw?.reviewsCount       === 'number' ? raw.reviewsCount :
    typeof raw?.numberOfReviews    === 'number' ? raw.numberOfReviews :
    typeof raw?.reviews            === 'number' ? raw.reviews :
    null

  // ── calendar ────────────────────────────────────────────────
  // actors may return different field names for calendar data
  const rawCalendar: any[] =
    raw?.calendar        ??
    raw?.availability    ??
    raw?.calendarMonths  ??
    []

  // flatten nested months structure if needed
  const flatCalendar: any[] = rawCalendar.flatMap((entry: any) => {
    // some actors wrap days inside { month, days: [] }
    if (Array.isArray(entry?.days)) return entry.days
    return entry
  })

  const calendar: CalendarDay[] = flatCalendar
    .filter((d: any) => d?.date || d?.calendarDate)
    .map((d: any) => {
      const rawPrice = d.price ?? d.pricing ?? null
      let amount: number | undefined
      if (typeof rawPrice === 'number') {
        amount = rawPrice
      } else if (rawPrice?.amount != null) {
        amount = Number(rawPrice.amount)
      } else if (rawPrice?.localPrice != null) {
        amount = Number(rawPrice.localPrice)
      }
      return {
        date:      d.date ?? d.calendarDate ?? '',
        available: d.available ?? d.isAvailable ?? d.is_available ?? (d.blocked != null ? !d.blocked : true),
        price:     amount != null && amount > 0 ? { amount } : undefined,
      }
    })

  return { listingId: id, nome, thumbnail, rating, reviewCount, calendar }
}

/* ── Revenue estimation ──────────────────────────────────── */

/**
 * Estimate monthly revenue from ADR and occupancy rate.
 * Returns null if either input is missing or zero.
 */
export function computeRevenueEstimate(
  adr: number | null | undefined,
  ocupacao: number | null | undefined, // 0-100
  days = 30,
): number | null {
  if (adr == null || ocupacao == null || adr <= 0 || ocupacao <= 0) return null
  return Math.round(adr * (ocupacao / 100) * days)
}
