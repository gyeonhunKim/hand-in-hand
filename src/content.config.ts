import { defineCollection, z } from 'astro:content';
import { glob, file } from 'astro/loaders';

/**
 * One review per title per language:
 *   src/content/titles/<slug>/en.md   (English, the main language)
 *   src/content/titles/<slug>/ko.md   (Korean)
 */
const titles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/titles' }),
  schema: z.object({
    title: z.string(),                 // title in this language
    originalTitle: z.string(),         // Korean title
    year: z.number(),
    type: z.enum(['drama', 'movie', 'variety']),
    episodes: z.number().optional(),
    genres: z.array(z.string()).default([]),
    rating: z.number().min(0).max(5),  // my score out of 5 (halves allowed)
    verdict: z.string(),               // one-line verdict shown on cards
    spoilers: z.enum(['none', 'light', 'full']).default('none'), // shown in the page title
    // A free-licensed photo (e.g. Wikimedia Commons) shown on the review, always with credit.
    photo: z.object({ src: z.string(), caption: z.string(), credit: z.string(), url: z.string().url() }).optional(),
    // YouTube video id of an OFFICIAL trailer (Netflix / broadcaster channel only), embedded instead of a poster.
    trailer: z.string().regex(/^[\w-]{11}$/).optional(),
    description: z.string(),           // for search engines
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    draft: z.boolean().default(false),
    translate: z.boolean().default(true),     // false: country-targeted post, no machine translation into other languages
    srcHash: z.string().optional(),
    handEdited: z.boolean().optional(),            // set on machine translations: hash of the English source they were made from
  }),
});

/**
 * Where a title can be watched legally, per country. Checked by hand.
 *   src/content/availability/<slug>.json
 */
const availability = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/availability' }),
  schema: z.object({
    checkedAt: z.coerce.date(),
    regions: z.record(
      z.string().length(2), // ISO country code, e.g. "US"
      z.array(z.object({
        service: z.string(), // key in src/data/services.ts
        access: z.enum(['subscription', 'free', 'rent', 'buy']).default('subscription'),
      })),
    ),
  }),
});

/**
 * Real K-culture events in Europe (K-pop parties, concerts, film festivals...).
 *   src/content/events/<id>.json   — always with the official link.
 */
const events = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/events' }),
  schema: z.object({
    name: z.string(),
    kind: z.enum(['party', 'concert', 'film', 'festival', 'culture']),
    city: z.string(),
    country: z.string().length(2),
    venue: z.string().optional(),
    start: z.coerce.date(),
    end: z.coerce.date().optional(),
    url: z.string().url(),          // official page or ticket link
    organizer: z.string().optional(),
    note: z.object({ en: z.string(), ko: z.string() }).optional(),
    draft: z.boolean().default(false),
  }),
});

/**
 * Korean words and phrases from the shows we review (all in one file).
 *   src/content/words.json
 */
const words = defineCollection({
  loader: file('src/content/words.json'),
  schema: z.object({
    korean: z.string(),
    romanization: z.string(),           // Revised Romanization (+ common spelling)
    meaning: z.object({ en: z.string(), ko: z.string(), ja: z.string().optional() }),
    explanation: z.object({ en: z.string(), ko: z.string() }),
    example: z.object({ ko: z.string(), romanization: z.string(), en: z.string() }).optional(),
    level: z.enum(['beginner', 'intermediate']).default('beginner'),
    from: z.array(z.string()).default([]), // title or post slugs
    // Optional search-result title/description (from Search Console: what people actually search).
    seo: z.object({ title: z.object({ en: z.string().optional(), ko: z.string().optional() }).optional(), desc: z.object({ en: z.string().optional(), ko: z.string().optional() }).optional() }).optional(),
    // Optional deeper guide for words people search a lot: extra sections, more examples and an FAQ (also sent as FAQPage data).
    more: z.array(z.object({ h: z.object({ en: z.string(), ko: z.string() }), p: z.object({ en: z.string(), ko: z.string() }) })).optional(),
    examples: z.array(z.object({ ko: z.string(), romanization: z.string(), en: z.string() })).optional(),
    faq: z.array(z.object({ q: z.object({ en: z.string(), ko: z.string() }), a: z.object({ en: z.string(), ko: z.string() }) })).optional(),
  }),
});

/**
 * Articles: K-beauty, idols, music, Top 5 lists...
 *   src/content/posts/<slug>/en.md and ko.md
 */
const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    // Optional search-result title/description (<title>, og:title, meta description only; the H1 keeps `title`). Keep seoTitle ≤ 50 chars (" | KChingu" is added).
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
    category: z.enum(['beauty', 'idols', 'music', 'learn', 'dramas', 'travel']),
    series: z.enum(['top5', 'debate', 'europe', 'local', 'hot', 'idoltrip', 'beyond']).optional(),
    level: z.enum(['beginner', 'intermediate', 'advanced']).optional(), // Korean lessons only: badge on the card + filter on /learn/ (no level = culture)
    sticker: z.string().default('hanguk'),     // file in public/stickers (without .webp)
    thumb: z.string().optional(),              // Korean keyword(s) on the card thumbnail, e.g. "교통 · 티머니" (else picked from the text)
    image: z.string().optional(),              // e.g. /infographics/korean-colors.png (hero, share image, thumbnail)
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    live: z.boolean().default(false),          // a page we keep updating (schedules, who is serving now…): banner + LIVE badge
    words: z.array(z.string()).default([]),    // Korean corner: ids from words.json
    sources: z.array(z.object({ title: z.string(), url: z.string().url() })).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { titles, availability, events, words, posts };
