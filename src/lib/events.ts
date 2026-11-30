import { getCollection } from 'astro:content';

/** Upcoming events, soonest first. The site rebuilds daily, so past events drop off. */
export async function getUpcomingEvents() {
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const all = await getCollection('events', ({ data }) =>
    (import.meta.env.DEV || !data.draft) && (data.end ?? data.start) >= today);
  return all.sort((a, b) => a.data.start.valueOf() - b.data.start.valueOf());
}
