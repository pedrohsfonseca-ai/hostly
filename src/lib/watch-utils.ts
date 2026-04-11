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
 * Map raw Apify actor output to a consistent internal shape.
 *
 * Supported actors (April 2026 research):
 *   curious_coder~airbnb-scraper  — primary, FREE, 99.98% success
 *   agenscrape~airbnb-availability-calendar — fallback calendar actor
 *   tri_angle~airbnb-scraper — general scraper (no per-day calendar)
 */
export function normaliseApifyResult(raw: any): NormalisedListing {
  // ── listing ID ──────────────────────────────────────────────
  const id = String(
    raw?.id          ??
    raw?.listingId   ??
    raw?.listing_id  ??
    raw?.listing?.id ??
    raw?.roomId      ??
    ''
  )

  // ── name ────────────────────────────────────────────────────
  const nome: string | null =
    raw?.name          ??
    raw?.title         ??
    raw?.listingName   ??
    raw?.listing?.name ??
    raw?.pdpName       ??
    null

  // ── thumbnail ───────────────────────────────────────────────
  const photos: any[] =
    raw?.photos  ??
    raw?.images  ??
    raw?.listing?.contextualPictures ??
    []
  const fp = photos[0]
  const thumbnail: string | null =
    typeof fp === 'string' ? fp :
    fp?.large    ? fp.large    :
    fp?.picture  ? fp.picture  :
    fp?.url      ? fp.url      :
    fp?.baseUrl  ? fp.baseUrl  :
    raw?.primaryPhotoUrl        ??
    raw?.thumbnail              ??
    null

  // ── rating ──────────────────────────────────────────────────
  // curious_coder returns aggregatedRating.overallRating (0-5 scale)
  const aggRating = raw?.aggregatedRating ?? raw?.aggregated_rating
  const rating: number | null =
    typeof aggRating?.overallRating === 'number' ? aggRating.overallRating :
    typeof aggRating?.overall       === 'number' ? aggRating.overall :
    typeof raw?.stars               === 'number' ? raw.stars :
    typeof raw?.rating              === 'number' ? raw.rating :
    typeof raw?.avgRating           === 'number' ? raw.avgRating :
    typeof raw?.starRating          === 'number' ? raw.starRating :
    typeof raw?.reviewScore         === 'number' ? raw.reviewScore :
    null

  // ── review count ────────────────────────────────────────────
  const reviewCount: number | null =
    typeof raw?.reviewsCount    === 'number' ? raw.reviewsCount :
    typeof raw?.numberOfReviews === 'number' ? raw.numberOfReviews :
    typeof raw?.numReviews      === 'number' ? raw.numReviews :
    typeof aggRating?.reviewCount === 'number' ? aggRating.reviewCount :
    null

  // ── calendar ────────────────────────────────────────────────
  // Field names vary by actor:
  //   curious_coder  → calendar | availabilityCalendar | calendarDays
  //   agenscrape     → the dataset items ARE individual calendar days
  //   tri_angle      → calendar (but may be empty)
  const rawCalendar: any[] =
    raw?.calendar             ??
    raw?.availabilityCalendar ??
    raw?.calendarDays         ??
    raw?.availability         ??
    raw?.calendarMonths       ??
    []

  // Some actors wrap days inside { month, days: [] } — flatten
  const flatCalendar: any[] = rawCalendar.flatMap((entry: any) => {
    if (Array.isArray(entry?.days))  return entry.days
    if (Array.isArray(entry?.dates)) return entry.dates
    return entry
  })

  // agenscrape returns the whole item as a calendar day (no nesting)
  // detect by checking if the raw item itself has a date field but no id
  const isSingleDayRecord = !raw?.id && !raw?.listingId && (raw?.date || raw?.calendarDate)
  const calendarSource = isSingleDayRecord ? [raw] : flatCalendar

  const calendar: CalendarDay[] = calendarSource
    .filter((d: any) => d?.date || d?.calendarDate)
    .map((d: any) => {
      // price resolution — multiple shapes
      const rawPrice = d.price ?? d.pricing ?? d.nightly_price ?? null
      let amount: number | undefined
      if (typeof rawPrice === 'number' && rawPrice > 0) {
        amount = rawPrice
      } else if (rawPrice?.amount   != null) { amount = Number(rawPrice.amount) }
        else if (rawPrice?.localPrice != null) { amount = Number(rawPrice.localPrice) }
        else if (rawPrice?.basePrice  != null) { amount = Number(rawPrice.basePrice) }

      // availability resolution
      const available: boolean =
        d.available    != null ? Boolean(d.available) :
        d.isAvailable  != null ? Boolean(d.isAvailable) :
        d.is_available != null ? Boolean(d.is_available) :
        d.bookable     != null ? Boolean(d.bookable) :
        d.blocked      != null ? !d.blocked :
        true

      return {
        date:      String(d.date ?? d.calendarDate ?? ''),
        available,
        price:     amount != null && amount > 0 ? { amount } : undefined,
      }
    })
    .filter((d) => d.date.length > 0)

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
