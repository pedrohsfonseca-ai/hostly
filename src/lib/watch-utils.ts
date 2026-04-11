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
 * Confirmed field names (debug run April 2026):
 *
 * curious_coder~airbnb-scraper output:
 *   id · title · photos[{url,caption}] · starRating · reviewsCount
 *   costPerNight (number|null) · available (boolean) · ratings[]
 *   hostDetails · amenities · houseRules · description · location
 *   _agenscrapeCalendar  ← injected by scrape route from agenscrape actor
 *
 * agenscrape~airbnb-availability-calendar (per-day items):
 *   date · available · bookable · minNightStay · checkInAllowed
 *   checkOutAllowed · basePrice (if includePricing=true)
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
  // curious_coder uses "title" (e.g. "Entire rental unit in João Pessoa")
  const nome: string | null =
    raw?.title         ??   // curious_coder
    raw?.name          ??   // other actors
    raw?.listingName   ??
    raw?.listing?.name ??
    raw?.pdpName       ??
    null

  // ── thumbnail ───────────────────────────────────────────────
  // curious_coder: photos[0].url
  const photos: any[] =
    raw?.photos  ??
    raw?.images  ??
    raw?.listing?.contextualPictures ??
    []
  const fp = photos[0]
  const thumbnail: string | null =
    fp?.url      ? fp.url      :   // curious_coder confirmed
    fp?.large    ? fp.large    :
    fp?.picture  ? fp.picture  :
    fp?.baseUrl  ? fp.baseUrl  :
    typeof fp === 'string' ? fp :
    raw?.primaryPhotoUrl        ??
    raw?.thumbnail              ??
    null

  // ── rating ──────────────────────────────────────────────────
  // curious_coder: starRating (integer 1-5)
  // per-category ratings are in raw.ratings[] but we want the overall
  const aggRating = raw?.aggregatedRating ?? raw?.aggregated_rating
  const rating: number | null =
    typeof raw?.starRating          === 'number' ? raw.starRating       :  // curious_coder
    typeof aggRating?.overallRating === 'number' ? aggRating.overallRating :
    typeof raw?.stars               === 'number' ? raw.stars            :
    typeof raw?.rating              === 'number' ? raw.rating           :
    typeof raw?.avgRating           === 'number' ? raw.avgRating        :
    typeof raw?.reviewScore         === 'number' ? raw.reviewScore      :
    null

  // ── review count ────────────────────────────────────────────
  // curious_coder: reviewsCount
  const reviewCount: number | null =
    typeof raw?.reviewsCount    === 'number' ? raw.reviewsCount    :  // curious_coder
    typeof raw?.numberOfReviews === 'number' ? raw.numberOfReviews :
    typeof raw?.numReviews      === 'number' ? raw.numReviews      :
    typeof aggRating?.reviewCount === 'number' ? aggRating.reviewCount :
    null

  // ── calendar ────────────────────────────────────────────────
  //
  // PRIMARY source: _agenscrapeCalendar (injected by scrape route)
  //   Each item: { date, available, bookable, basePrice? }
  //   "available: false" = day is already booked
  //   "basePrice" = nightly rate when pricing enrichment is on
  //
  // FALLBACK: curious_coder has no per-day calendar, but we try other fields
  //   for backwards-compat with any future actor changes.

  const agenscrapeItems: any[] = raw?._agenscrapeCalendar ?? []

  let calendar: CalendarDay[]

  if (agenscrapeItems.length > 0) {
    // costPerNight from curious_coder — used as ADR fallback when agenscrape
    // doesn't include pricing (includePricing=false)
    const fallbackPrice: number | null =
      typeof raw?.costPerNight === 'number' && raw.costPerNight > 0
        ? raw.costPerNight
        : null

    calendar = agenscrapeItems
      .filter((d: any) => d?.date)
      .map((d: any) => {
        // agenscrape: available=true means the day IS free to book
        // a booked/blocked day has available=false
        const available: boolean = d.available ?? d.bookable ?? true
        // price: basePrice from pricing enrichment, or fallback from curious_coder
        const priceAmount: number | null =
          typeof d.basePrice === 'number' && d.basePrice > 0 ? d.basePrice :
          typeof d.price     === 'number' && d.price     > 0 ? d.price     :
          fallbackPrice
        return {
          date:      String(d.date),
          available,
          price:     priceAmount != null ? { amount: priceAmount } : undefined,
        }
      })
  } else {
    // No agenscrape data — try standard calendar fields from other actors
    const rawCalendar: any[] =
      raw?.calendar             ??
      raw?.availabilityCalendar ??
      raw?.calendarDays         ??
      raw?.availability         ??
      raw?.calendarMonths       ??
      []

    const flatCalendar: any[] = rawCalendar.flatMap((entry: any) => {
      if (Array.isArray(entry?.days))  return entry.days
      if (Array.isArray(entry?.dates)) return entry.dates
      return entry
    })

    calendar = flatCalendar
      .filter((d: any) => d?.date || d?.calendarDate)
      .map((d: any) => {
        const rawPrice = d.price ?? d.pricing ?? d.nightly_price ?? null
        let amount: number | undefined
        if      (typeof rawPrice === 'number' && rawPrice > 0) { amount = rawPrice }
        else if (rawPrice?.amount    != null) { amount = Number(rawPrice.amount) }
        else if (rawPrice?.basePrice != null) { amount = Number(rawPrice.basePrice) }
        else if (rawPrice?.localPrice!= null) { amount = Number(rawPrice.localPrice) }

        const available: boolean =
          d.available    != null ? Boolean(d.available)    :
          d.isAvailable  != null ? Boolean(d.isAvailable)  :
          d.is_available != null ? Boolean(d.is_available) :
          d.bookable     != null ? Boolean(d.bookable)     :
          d.blocked      != null ? !d.blocked              :
          true

        return {
          date:      String(d.date ?? d.calendarDate ?? ''),
          available,
          price:     amount != null && amount > 0 ? { amount } : undefined,
        }
      })
      .filter((d) => d.date.length > 0)
  }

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
