import type { MetadataRoute } from 'next'

import { DIFFERENTIEERREGELS_PAD } from '@/content/theory/differentieerregels'
import { EXAMENTRAINING_PAD } from '@/content/theory/examentraining'
import { EXTREME_WAARDEN_PAD } from '@/content/theory/extreme-waarden'
import { KETTINGREGEL_PAD } from '@/content/theory/kettingregel'
import { MACHTSREGEL_PAD } from '@/content/theory/machtsregel'
import { PRODUCTREGEL_PAD } from '@/content/theory/productregel'
import { QUOTIENTREGEL_PAD } from '@/content/theory/quotientregel'
import { RAAKLIJN_PAD } from '@/content/theory/raaklijn'
import { SOMREGEL_PAD } from '@/content/theory/somregel'
import { getVoorbeelden, voorbeeldPad } from '@/content/voorbeelden'
import { routing } from '@/i18n/routing'
import { SITE_URL } from '@/lib/seo'
import { getUitlegVideos, uitlegVideoPad } from '@/lib/videos'

// De pagina's staan in `src/app/[locale]`, dus hun echte adres begint met een
// taalcode. Zonder taalcode werkt het ook, maar via een doorverwijzing — en in
// een sitemap hoort het adres te staan waar de pagina zelf op antwoordt.
const TAAL = routing.defaultLocale

// Alleen pagina's die een zoekmachine mag bezoeken. De persoonlijke pagina's
// (en ook inloggen en registreren) staan in `robots.ts` op niet-bezoeken, dus
// die horen hier niet bij.
//
// De voorbeeldpagina's krijgen een echte `lastmod`, uit `laatstGewijzigd` in
// `voorbeelden.ts` (AFG-959). De rest laten we zonder: daarvan kennen we de
// echte wijzigingsdatum niet, en een datum van "nu" bij elke opvraag negeert
// Google toch (AFG-353).
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${SITE_URL}/${TAAL}`,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${SITE_URL}/${TAAL}/privacy`,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/${TAAL}/hoe-het-werkt`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/${TAAL}/over`,
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/${TAAL}/theorie`,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/${TAAL}${DIFFERENTIEERREGELS_PAD}`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/${TAAL}${KETTINGREGEL_PAD}`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/${TAAL}${PRODUCTREGEL_PAD}`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/${TAAL}${QUOTIENTREGEL_PAD}`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/${TAAL}${SOMREGEL_PAD}`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/${TAAL}${MACHTSREGEL_PAD}`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/${TAAL}${RAAKLIJN_PAD}`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/${TAAL}${EXTREME_WAARDEN_PAD}`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/${TAAL}${EXAMENTRAINING_PAD}`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/${TAAL}/uitleg-videos`,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/${TAAL}/video-aanvragen`,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/${TAAL}/voorbeeld`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    ...getUitlegVideos().map((video) => ({
      url: `${SITE_URL}/${TAAL}${uitlegVideoPad(video.slug)}`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    ...getVoorbeelden().map((voorbeeld) => ({
      url: `${SITE_URL}/${TAAL}${voorbeeldPad(voorbeeld.slug)}`,
      lastModified: voorbeeld.laatstGewijzigd,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ]
}
