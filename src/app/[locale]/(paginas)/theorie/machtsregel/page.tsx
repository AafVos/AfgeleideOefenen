import { Suspense } from 'react'
import { TheorieOefenActies } from '@/components/theorie-oefen-acties'
import { DIFFERENTIEERREGELS_PAD } from '@/content/theory/differentieerregels'
import { Math as TeX, RichMath } from '@/components/math'
import {
  MACHTSREGEL_ANTWOORD_EERST,
  MACHTSREGEL_FAQ,
  MACHTSREGEL_FORMULE,
  MACHTSREGEL_OEFENEN,
  MACHTSREGEL_OMSCHRIJVING,
  MACHTSREGEL_PAD,
  MACHTSREGEL_STAPPEN,
  MACHTSREGEL_TITEL,
  MACHTSREGEL_VOORBEELDEN,
  MACHTSREGEL_ZOEKTITEL,
} from '@/content/theory/machtsregel'
import { canoniek, deelkaart, faqSchema, jsonLdMarkup, paginaAdres } from '@/lib/seo'
import { WiskundeMetAafVideos } from '@/components/wiskunde-met-aaf-videos'
import { YoutubeWelkom } from '@/components/youtube-welkom'
import { proberenVanOefenen } from '@/lib/practice/proberen'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  return {
    title: MACHTSREGEL_ZOEKTITEL,
    description: MACHTSREGEL_OMSCHRIJVING,
    alternates: canoniek(locale, MACHTSREGEL_PAD),
    openGraph: deelkaart(locale, MACHTSREGEL_PAD, {
      title: MACHTSREGEL_ZOEKTITEL,
      description: MACHTSREGEL_OMSCHRIJVING,
    }),
  }
}

export default async function MachtsregelPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const adres = paginaAdres(locale, MACHTSREGEL_PAD)
  const faqKaartje = faqSchema(adres, 'veelgestelde-vragen', MACHTSREGEL_FAQ)

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdMarkup(faqKaartje) }}
      />
      <p className="text-sm font-medium uppercase tracking-wider text-accent">Theorie</p>
      <h1 className="mt-2 font-serif text-4xl text-text sm:text-[2.75rem]">{MACHTSREGEL_TITEL}</h1>

      <Suspense fallback={null}>
        <YoutubeWelkom
          ctaHref={proberenVanOefenen(MACHTSREGEL_OEFENEN)}
          ctaDataMeet="theorie-youtube-probeer"
        />
      </Suspense>

      <p className="mt-6 text-lg font-medium text-text">{MACHTSREGEL_ANTWOORD_EERST}</p>

      <p className="mt-3 text-lg text-text-muted">
        Je gebruikt de machtsregel bij een macht van x. De macht komt naar voren en wordt
        daarna één lager.
      </p>
      <p className="mt-3 text-text-muted">
        <RichMath source="$f$ is de functie die je differentieert. $a$ is het getal voor de $x$, $n$ is de macht." />
      </p>

      <div className="mt-8 flex flex-col items-center gap-2 overflow-x-auto rounded-xl bg-accent-light/60 px-4 py-5 text-center text-[0.95em] leading-loose">
        {MACHTSREGEL_FORMULE.map((regel) => (
          <TeX key={regel} tex={regel} wrap />
        ))}
      </div>

      <section className="mt-12">
        <h2 className="font-serif text-2xl text-text">Stappenplan</h2>
        <ol start={0} className="mt-4 space-y-4">
          {MACHTSREGEL_STAPPEN.map((stap) => (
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
          {MACHTSREGEL_VOORBEELDEN.map((voorbeeld) => (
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

      <WiskundeMetAafVideos pagina="machtsregel" />

      <TheorieOefenActies
        oefenen={MACHTSREGEL_OEFENEN}
        extra={[
          { href: '/theorie#kaart-h6-machten_herschrijven', label: 'Wortels en negatieve machten' },
          { href: DIFFERENTIEERREGELS_PAD, label: 'Alle differentieerregels' },
        ]}
      />
    </div>
  )
}
