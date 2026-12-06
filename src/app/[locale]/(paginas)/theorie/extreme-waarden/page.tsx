import { Suspense } from 'react'
import { TheorieOefenActies } from '@/components/theorie-oefen-acties'
import { DIFFERENTIEERREGELS_PAD } from '@/content/theory/differentieerregels'
import { Math as TeX, RichMath } from '@/components/math'
import {
  EXTREME_WAARDEN_ANTWOORD_EERST,
  EXTREME_WAARDEN_FAQ,
  EXTREME_WAARDEN_FORMULE,
  EXTREME_WAARDEN_OEFENEN,
  EXTREME_WAARDEN_OMSCHRIJVING,
  EXTREME_WAARDEN_PAD,
  EXTREME_WAARDEN_STAPPEN,
  EXTREME_WAARDEN_TITEL,
  EXTREME_WAARDEN_VOORBEELDEN,
  EXTREME_WAARDEN_ZOEKTITEL,
} from '@/content/theory/extreme-waarden'
import { canoniek, deelkaart, faqSchema, jsonLdMarkup, paginaAdres } from '@/lib/seo'
import { YoutubeWelkom } from '@/components/youtube-welkom'
import { proberenVanOefenen } from '@/lib/practice/proberen'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  return {
    title: EXTREME_WAARDEN_ZOEKTITEL,
    description: EXTREME_WAARDEN_OMSCHRIJVING,
    alternates: canoniek(locale, EXTREME_WAARDEN_PAD),
    openGraph: deelkaart(locale, EXTREME_WAARDEN_PAD, {
      title: EXTREME_WAARDEN_ZOEKTITEL,
      description: EXTREME_WAARDEN_OMSCHRIJVING,
    }),
  }
}

export default async function ExtremeWaardenPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const adres = paginaAdres(locale, EXTREME_WAARDEN_PAD)
  const faqKaartje = faqSchema(adres, 'veelgestelde-vragen', EXTREME_WAARDEN_FAQ)

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdMarkup(faqKaartje) }}
      />
      <p className="text-sm font-medium uppercase tracking-wider text-accent">Theorie</p>
      <h1 className="mt-2 font-serif text-4xl text-text sm:text-[2.75rem]">{EXTREME_WAARDEN_TITEL}</h1>

      <Suspense fallback={null}>
        <YoutubeWelkom
          ctaHref={proberenVanOefenen(EXTREME_WAARDEN_OEFENEN)}
          ctaDataMeet="theorie-youtube-probeer"
        />
      </Suspense>

      <p className="mt-6 text-lg font-medium text-text">{EXTREME_WAARDEN_ANTWOORD_EERST}</p>

      <p className="mt-3 text-lg text-text-muted">
        Een extreme waarde is een top: de grootste of de kleinste waarde in de buurt. Daar
        is de helling van de grafiek nul.
      </p>
      <p className="mt-3 text-text-muted">
        <RichMath source="$f$ is de functie. $f'$ is de helling, $f''$ zegt of de top een maximum of een minimum is." />
      </p>

      <div className="mt-8 flex flex-col items-center gap-2 overflow-x-auto rounded-xl bg-accent-light/60 px-4 py-5 text-center text-[0.95em] leading-loose">
        {EXTREME_WAARDEN_FORMULE.map((regel) => (
          <TeX key={regel} tex={regel} wrap />
        ))}
      </div>

      <section className="mt-12">
        <h2 className="font-serif text-2xl text-text">Stappenplan</h2>
        <ol start={0} className="mt-4 space-y-4">
          {EXTREME_WAARDEN_STAPPEN.map((stap) => (
            <li key={stap.n} className="flex items-start gap-3 text-text-muted">
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-light text-sm font-medium text-accent">
                {stap.n}
              </span>
              <span className="min-w-0 pt-1">
                <RichMath source={stap.tekst} />
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl text-text">Drie voorbeelden</h2>
        <ul className="mt-4 space-y-4">
          {EXTREME_WAARDEN_VOORBEELDEN.map((voorbeeld) => (
            <li
              key={voorbeeld.opgave}
              className="min-w-0 overflow-x-auto rounded-xl border border-border bg-surface px-4 py-4"
            >
              <p className="text-text">
                <TeX tex={voorbeeld.opgave} wrap />
              </p>
              <ol className="mt-3 space-y-2 border-t border-border pt-3 text-sm text-text-muted">
                {voorbeeld.stappen.map((stap) => (
                  <li key={stap}>
                    <RichMath source={stap} />
                  </li>
                ))}
              </ol>
              <p className="mt-3 border-t border-border pt-3 text-text">
                <span className="text-text-muted">Antwoord: </span>
                <TeX tex={voorbeeld.antwoord} wrap />
              </p>
            </li>
          ))}
        </ul>
      </section>

      <TheorieOefenActies
        oefenen={EXTREME_WAARDEN_OEFENEN}
        extra={[{ href: DIFFERENTIEERREGELS_PAD, label: 'Alle differentieerregels' }]}
      />
    </div>
  )
}
