// schema.org MusicEvent for concerts / fan meetings (Google "Event" rich result fields).
// Only facts we have: no invented prices or organizers. Google flags an incomplete `offers` (no price,
// priceCurrency, availability, validFrom) and an `organizer` without url (GSC, 2026-12-10), so both are
// emitted only when the data really has them; otherwise the source / ticket notice goes in the event's `url`.
export interface EvIn {
  name: string; start: string; end?: string; artist: string;
  place?: string; city?: string; area?: string; country?: string; street?: string;
  url?: string; organizer?: string; organizerUrl?: string; description?: string; image?: string;
  // Real ticket data only (e.g. free entry: price 0). All of price + currency are needed for an Offer.
  price?: number; currency?: string; availability?: 'InStock' | 'SoldOut' | 'PreOrder'; validFrom?: string; ticketUrl?: string;
}
const SITE = 'https://kchingu.net';
export function musicEvent(e: EvIn) {
  const city = e.city || e.area || 'Seoul';
  return {
    '@type': 'MusicEvent',
    name: e.name,
    startDate: e.start,
    endDate: e.end || e.start,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    description: e.description || `${e.name}, ${[e.place, city].filter(Boolean).join(', ')}`,
    ...(e.image ? { image: e.image.startsWith('http') ? e.image : SITE + e.image } : {}),
    performer: { '@type': 'MusicGroup', name: e.artist },
    ...(e.url ? { url: e.url } : {}),
    ...(e.organizer && e.organizerUrl ? { organizer: { '@type': 'Organization', name: e.organizer, url: e.organizerUrl } } : {}),
    location: {
      '@type': 'Place', name: e.place || city,
      address: { '@type': 'PostalAddress', ...(e.street ? { streetAddress: e.street } : {}), addressLocality: city, addressCountry: e.country || 'KR' },
    },
    ...(e.price != null && e.currency ? { offers: {
      '@type': 'Offer', price: e.price, priceCurrency: e.currency, url: e.ticketUrl || e.url,
      ...(e.availability ? { availability: `https://schema.org/${e.availability}` } : {}),
      ...(e.validFrom ? { validFrom: e.validFrom } : {}),
    } } : {}),
  };
}
