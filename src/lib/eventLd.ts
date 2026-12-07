// schema.org MusicEvent for concerts / fan meetings (Google "Event" rich result fields).
// Only facts we have: no invented prices or organizers. Organizer = data field if given, else the artist
// (tours are announced as the artist's own); offers point to the official notice / ticket info URL.
export interface EvIn {
  name: string; start: string; end?: string; artist: string;
  place?: string; city?: string; area?: string; country?: string; street?: string;
  url?: string; organizer?: string; description?: string; image?: string;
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
    organizer: { '@type': 'Organization', name: e.organizer || e.artist },
    location: {
      '@type': 'Place', name: e.place || city,
      address: { '@type': 'PostalAddress', ...(e.street ? { streetAddress: e.street } : {}), addressLocality: city, addressCountry: e.country || 'KR' },
    },
    ...(e.url ? { offers: { '@type': 'Offer', url: e.url } } : {}),
  };
}
