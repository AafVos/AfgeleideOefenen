import { describe, expect, it } from 'vitest'

import sitemap from '@/app/sitemap'

import {
  getVoorbeeld,
  getVoorbeelden,
  getVoorbeeldIndex,
  VOORBEELD_INDEX_SLUGS,
  voorbeeldIndexPad,
  voorbeeldOefenVraag,
  voorbeeldPad,
  voorbeeldTitel,
  voorbeeldWatIsVraag,
} from './voorbeelden'

describe('antwoordpagina-s', () => {
  const voorbeelden = getVoorbeelden()

  it('heeft dertig eigen pagina-s met een uniek adres', () => {
    expect(voorbeelden).toHaveLength(30)
    const slugs = voorbeelden.map((voorbeeld) => voorbeeld.slug)
    expect(new Set(slugs).size).toBe(30)
    for (const voorbeeld of voorbeelden) {
      expect(voorbeeld.slug).toMatch(/^[a-z0-9-]+$/)
      expect(voorbeeldPad(voorbeeld.slug)).toBe(`/voorbeeld/${voorbeeld.slug}`)
      expect(getVoorbeeld(voorbeeld.slug)?.kop).toBe(voorbeeld.kop)
      expect(getVoorbeeld(`  ${voorbeeld.slug}  `)?.slug).toBe(voorbeeld.slug)
    }
    expect(getVoorbeeld('bestaat-niet')).toBeNull()
    expect(getVoorbeeld('  ')).toBeNull()
  })

  it('zet de vraag als kop en het antwoord meteen in de tekst', () => {
    for (const voorbeeld of voorbeelden) {
      expect(voorbeeld.kop.startsWith('De afgeleide van ')).toBe(true)
      expect(voorbeeld.omschrijving.length).toBeGreaterThan(40)
      expect(voorbeeld.antwoordTekst.length).toBeGreaterThan(20)
      expect(voorbeeld.antwoordTekst).not.toMatch(/\\/)
      expect(voorbeeld.functie.length).toBeGreaterThan(0)
      expect(voorbeeld.antwoord).not.toContain("f'")
    }
  })

  it('werkt elk voorbeeld uit in stap 0 tot en met 3, met f', () => {
    // Een zuivere macht van x volgt de machtsregel. Geen binnenfunctie die gewoon x is.
    const machtsregelOpX = new Set([
      'wortel-x',
      'x-kwadraat',
      'x-tot-de-derde',
      'een-gedeeld-door-x',
    ])
    // Een standaardafgeleide ken je uit je hoofd. Ook hier geen binnenfunctie die gewoon x is.
    const standaardafgeleide = new Set(['e-tot-de-x', 'ln-x', 'sin-x', 'cos-x', 'tan-x'])
    for (const voorbeeld of voorbeelden) {
      expect(voorbeeld.stappen).toHaveLength(4)
      expect(voorbeeld.stappen[0]).toMatch(/^Stap 0\./)
      expect(voorbeeld.stappen[1]).toMatch(/^Stap 1\./)
      expect(voorbeeld.stappen[2]).toMatch(/^Stap 2\./)
      expect(voorbeeld.stappen[3]).toMatch(/^Stap 3\./)
      const tekst = [...voorbeeld.stappen, voorbeeld.fout].join(' ')
      expect(tekst).toMatch(/\$f/)
      if (machtsregelOpX.has(voorbeeld.slug)) {
        expect(tekst).toMatch(/machtsregel/)
        expect(tekst).toMatch(/\$a =/)
        expect(tekst).toMatch(/\$n =/)
        expect(tekst).not.toMatch(/\$h\(/)
        expect(tekst).not.toMatch(/\$g/)
      } else if (standaardafgeleide.has(voorbeeld.slug)) {
        expect(tekst).toMatch(/standaardafgeleide/)
        expect(tekst).not.toMatch(/\$h\(/)
        expect(tekst).not.toMatch(/\$g/)
      } else {
        expect(tekst).toMatch(/\$g/)
        expect(tekst).toMatch(/\$h/)
      }
      expect(tekst).not.toMatch(/\$[uv]\(/)
      expect(tekst).not.toMatch(/\b[uv]\(/)
      expect(voorbeeld.fout.length).toBeGreaterThan(20)
      expect(`${voorbeeld.kop} ${voorbeeld.omschrijving} ${tekst}`).not.toMatch(
        /som\s*\d|#\d+|hoofdstuk\s+\d/i,
      )
    }
  })

  it('wijst naar de soort som, drie tot vijf verwante pagina-s en de theorie', () => {
    for (const voorbeeld of voorbeelden) {
      expect(voorbeeld.oefenen).toContain('van=voorbeeld')
      expect(voorbeeld.oefenen).toContain('topic=')
      expect(voorbeeld.oefenen).toContain('cluster=')
      expect(voorbeeld.oefenen.startsWith('/oefenen?')).toBe(true)
      expect(voorbeeld.theoriePad.startsWith('/theorie')).toBe(true)
      expect(voorbeeld.theorieNaam.length).toBeGreaterThan(3)
      expect(voorbeeld.verwant.length).toBeGreaterThanOrEqual(3)
      expect(voorbeeld.verwant.length).toBeLessThanOrEqual(5)
      expect(new Set(voorbeeld.verwant).size).toBe(voorbeeld.verwant.length)
      expect(voorbeeld.verwant).not.toContain(voorbeeld.slug)
      for (const slug of voorbeeld.verwant) {
        expect(getVoorbeeld(slug)?.slug).toBe(slug)
      }
    }
  })

  it('rekent elke afgeleide numeriek na', () => {
    const stap = 1e-5
    for (const voorbeeld of voorbeelden) {
      expect(voorbeeld.punten.length).toBeGreaterThan(1)
      for (const x of voorbeeld.punten) {
        const links = voorbeeld.f(x - stap)
        const rechts = voorbeeld.f(x + stap)
        const numeriek = (rechts - links) / (2 * stap)
        const verwacht = voorbeeld.df(x)
        expect(Number.isFinite(links)).toBe(true)
        expect(Number.isFinite(rechts)).toBe(true)
        expect(Number.isFinite(verwacht)).toBe(true)
        const schaal = Math.max(1, Math.abs(verwacht))
        expect(Math.abs(numeriek - verwacht) / schaal).toBeLessThan(1e-4)
      }
    }
  })

  it('zet "oefenen" in de titel voor de zoekmachine, los van de kop op de pagina', () => {
    for (const voorbeeld of voorbeelden) {
      const titel = voorbeeldTitel(voorbeeld)
      expect(titel).not.toMatch(/^De /)
      expect(titel.toLowerCase().endsWith(' oefenen')).toBe(true)
      expect(titel.length).toBeLessThanOrEqual(60)
    }
    expect(voorbeeldTitel(getVoorbeeld('e-tot-de-x-kwadraat')!)).toBe(
      'Afgeleide van e tot de macht x kwadraat (e^x^2) oefenen',
    )
  })

  it('begint de titel met "Wat is de ...?" op de informatieve-queries-pagina-s (AFG-894)', () => {
    const metVraagvormTitel = [
      'ln-x',
      'wortel-x',
      'sin-x',
      'een-gedeeld-door-x',
      'e-tot-de-x',
      'e-tot-de-2x',
      'cos-x',
    ]
    for (const slug of metVraagvormTitel) {
      const titel = voorbeeldTitel(getVoorbeeld(slug)!)
      expect(titel.startsWith('Wat is de afgeleide van')).toBe(true)
      expect(titel).toMatch(/\? Oefenen$/)
      // Geen standaardregel of antwoord in de titel: dat wacht op AFG-781.
      expect(titel).not.toContain(getVoorbeeld(slug)!.antwoordTekst)
    }
    expect(voorbeeldTitel(getVoorbeeld('ln-x')!)).toBe('Wat is de afgeleide van ln x (lnx)? Oefenen')
    expect(voorbeeldTitel(getVoorbeeld('sin-x')!)).toBe(
      'Wat is de afgeleide van sin x (sinx)? Oefenen',
    )
    expect(voorbeeldTitel(getVoorbeeld('cos-x')!)).toBe(
      'Wat is de afgeleide van cos x (cosx)? Oefenen',
    )
    expect(voorbeeldTitel(getVoorbeeld('wortel-x')!)).toBe(
      'Wat is de afgeleide van wortel x (√x)? Oefenen',
    )
    expect(voorbeeldTitel(getVoorbeeld('een-gedeeld-door-x')!)).toBe(
      'Wat is de afgeleide van 1 gedeeld door x? Oefenen',
    )
    expect(voorbeeldTitel(getVoorbeeld('e-tot-de-x')!)).toBe(
      'Wat is de afgeleide van e tot de macht x (e^x)? Oefenen',
    )
    expect(voorbeeldTitel(getVoorbeeld('e-tot-de-2x')!)).toBe(
      'Wat is de afgeleide van e tot de macht 2x (e^2x)? Oefenen',
    )

    const zonderVraagvormTitel = voorbeelden.filter((v) => !metVraagvormTitel.includes(v.slug))
    for (const voorbeeld of zonderVraagvormTitel) {
      expect(voorbeeldTitel(voorbeeld).startsWith('Wat is de')).toBe(false)
    }
  })

  it('zet de typvorm zonder spatie naast de leesbare vorm in de titel (AFG-704)', () => {
    const metTypVorm = [
      'ln-x',
      'sin-x',
      'cos-x',
      'e-tot-de-x-kwadraat',
      'e-tot-de-x',
      'e-tot-de-2x',
      'wortel-x',
    ]
    for (const slug of metTypVorm) {
      const voorbeeld = getVoorbeeld(slug)!
      expect(voorbeeld.typVorm).toBeTruthy()
      expect(voorbeeldTitel(voorbeeld)).toContain(`(${voorbeeld.typVorm})`)
      expect(voorbeeld.omschrijving).not.toContain(voorbeeld.typVorm)
    }
  })

  it('toont "Ook gezocht als" met typvormen op de drukste pagina-s (AFG-766)', () => {
    const metOokGezochtAls = [
      'een-gedeeld-door-x',
      'e-tot-de-x',
      'e-tot-de-x-kwadraat',
      'ln-x',
      'sin-x',
      'cos-x',
      'wortel-x',
      'e-tot-de-2x',
      'twee-tot-de-x',
      'wortel-x-kwadraat-plus-1',
      'x-tot-de-derde',
    ]
    for (const slug of metOokGezochtAls) {
      const voorbeeld = getVoorbeeld(slug)!
      expect(voorbeeld.ookGezochtAls).toBeDefined()
      expect(voorbeeld.ookGezochtAls!.length).toBeGreaterThan(0)
      for (const vorm of voorbeeld.ookGezochtAls!) {
        // Geen spoiler: het antwoord (bijvoorbeeld "cos(x)" op de sin-x-pagina) hoort hier niet in.
        expect(vorm).not.toContain(voorbeeld.antwoordTekst)
        expect(vorm.length).toBeGreaterThan(0)
      }
    }
  })

  it('toont de brug naar de examentraining op de drukste pagina-s (AFG-623)', () => {
    const metBrug = [
      'wortel-x',
      'een-gedeeld-door-x',
      'e-tot-de-x',
      'ln-x',
      'sin-x',
      'cos-x',
    ]
    for (const slug of metBrug) {
      expect(getVoorbeeld(slug)?.examenbrug).toBe(true)
    }
    const zonderBrug = voorbeelden.filter((v) => !metBrug.includes(v.slug))
    for (const voorbeeld of zonderBrug) {
      expect(voorbeeld.examenbrug).toBeFalsy()
    }
  })

  it('heeft een extra FAQ-vraag op de drukste pagina-s zonder klikken (AFG-658)', () => {
    const metUitgebreideFaq = [
      'een-gedeeld-door-x',
      'e-tot-de-x',
      'ln-x',
      'sin-x',
      'cos-x',
      'wortel-x',
      'e-tot-de-2x',
      'twee-tot-de-x',
      'wortel-x-kwadraat-plus-1',
      'x-tot-de-derde',
    ]
    // AFG-781/AFG-1112: op deze pagina's mag de meta de standaardregel tonen
    // (0% CTR bleef aanhouden); de rest blijft voorlopig belofte-eerst (AFG-586).
    const metStandaardregelInMeta = [
      'een-gedeeld-door-x',
      'ln-x',
      'sin-x',
      'wortel-x',
      'cos-x',
      'e-tot-de-x',
      'e-tot-de-2x',
    ]
    for (const slug of metUitgebreideFaq) {
      const voorbeeld = getVoorbeeld(slug)!
      expect(voorbeeld.faqUitgebreid).toBe(true)
      const vraag = voorbeeldOefenVraag(voorbeeld)
      expect(vraag.startsWith('Hoe oefen je de afgeleide van ')).toBe(true)
      expect(vraag.endsWith('?')).toBe(true)
      expect(voorbeeld.omschrijving).not.toBe(voorbeeld.antwoordTekst)
      if (metStandaardregelInMeta.includes(slug)) {
        expect(voorbeeld.omschrijving).toMatch(/^De afgeleide van .+ is /)
      } else {
        // Het antwoord op de extra vraag blijft belofte-eerst: geen kant-en-klaar antwoord.
        expect(voorbeeld.omschrijving).not.toMatch(/^De afgeleide van .+ is /)
      }
    }
    const zonderUitgebreideFaq = voorbeelden.filter((v) => !metUitgebreideFaq.includes(v.slug))
    for (const voorbeeld of zonderUitgebreideFaq) {
      expect(voorbeeld.faqUitgebreid).toBeFalsy()
      // De standaardregel staat alleen op pagina's met de extra FAQ-vraag hierboven.
      expect(voorbeeld.omschrijving).not.toMatch(/^De afgeleide van .+ is /)
    }
    expect(voorbeeldOefenVraag(getVoorbeeld('ln-x')!)).toBe('Hoe oefen je de afgeleide van ln x?')
  })

  it('toont de standaardregel in de meta, nooit het antwoord van de oefensommen (AFG-781/AFG-1112)', () => {
    const metStandaardregelInMeta = {
      'een-gedeeld-door-x': 'De afgeleide van 1/x is -1/x². Daarna drie sommen om te oefenen.',
      'ln-x': 'De afgeleide van ln x is 1/x. Daarna drie sommen om te oefenen.',
      'sin-x': 'De afgeleide van sin x is cos x. Daarna drie sommen om te oefenen.',
      'wortel-x':
        'De afgeleide van wortel x is 1 gedeeld door 2 wortel x. Daarna drie sommen om te oefenen.',
      'cos-x': 'De afgeleide van cos x is −sin x. Daarna drie sommen om te oefenen.',
      'e-tot-de-x':
        'De afgeleide van e tot de macht x is e tot de macht x. Daarna drie sommen om te oefenen.',
      'e-tot-de-2x':
        'De afgeleide van e tot de macht 2x is 2 keer e tot de macht 2x. Daarna drie sommen om te oefenen.',
    }
    for (const [slug, omschrijving] of Object.entries(metStandaardregelInMeta)) {
      expect(getVoorbeeld(slug)!.omschrijving).toBe(omschrijving)
    }
  })

  it('toont "Wat is de afgeleide...?" met de standaardregel op de top-voorbeeldpagina-s (AFG-780)', () => {
    const metWatIs = [
      'een-gedeeld-door-x',
      'ln-x',
      'sin-x',
      'wortel-x',
      'e-tot-de-2x',
      'cos-x',
      'e-tot-de-x',
      'twee-tot-de-x',
      'wortel-x-kwadraat-plus-1',
      'x-tot-de-derde',
    ]
    for (const slug of metWatIs) {
      const voorbeeld = getVoorbeeld(slug)!
      expect(voorbeeld.watIsZichtbaar).toBe(true)
      const vraag = voorbeeldWatIsVraag(voorbeeld)
      expect(vraag.startsWith('Wat is de afgeleide van ')).toBe(true)
      expect(vraag.endsWith('?')).toBe(true)
      // Zichtbaar antwoord is de standaardregel, geen spoiler van de oefensom.
      expect(voorbeeld.antwoordTekst.length).toBeGreaterThan(0)
    }
    const zonderWatIs = voorbeelden.filter((v) => !metWatIs.includes(v.slug))
    for (const voorbeeld of zonderWatIs) {
      expect(voorbeeld.watIsZichtbaar).toBeFalsy()
    }
    expect(voorbeeldWatIsVraag(getVoorbeeld('ln-x')!)).toBe('Wat is de afgeleide van ln x?')
    expect(voorbeeldWatIsVraag(getVoorbeeld('sin-x')!)).toBe('Wat is de afgeleide van sin x?')
    expect(voorbeeldWatIsVraag(getVoorbeeld('een-gedeeld-door-x')!)).toBe(
      'Wat is de afgeleide van 1 gedeeld door x?',
    )
  })

  it('toont "Ook gezocht: afgeleide van ln(2x)" als brug naar een andere functie (AFG-794)', () => {
    const lnX = getVoorbeeld('ln-x')!
    expect(lnX.ookGezochtFunctie).toBeDefined()
    const brug = lnX.ookGezochtFunctie!
    expect(brug.kop).toBe('Ook gezocht: afgeleide van ln(2x)')
    expect(brug.uitleg).toMatch(/kettingregel/)
    expect(brug.uitleg).toMatch(/\$g/)
    expect(brug.uitleg).toMatch(/\$h/)
    expect(brug.uitleg).not.toMatch(/\$f/)
    expect(brug.uitleg).not.toMatch(/\$[uv]\(/)
    expect(brug.uitleg).not.toMatch(/\b[uv]\(/)
    expect(brug.oefenen).toContain('van=ook-gezocht')
    expect(brug.oefenen.startsWith('/oefenen?')).toBe(true)
    // Rekenkundig nagekeken: afgeleide van ln(2x) is 1/x, net als de oefenstof waarnaar gelinkt wordt.
    expect(getVoorbeeld('ln-2x')!.antwoord).toBe('\\dfrac{1}{x}')

    const zonderBrug = voorbeelden.filter((v) => v.slug !== 'ln-x')
    for (const voorbeeld of zonderBrug) {
      expect(voorbeeld.ookGezochtFunctie).toBeUndefined()
    }
  })

  it('zet elke pagina in de sitemap', () => {
    const urls = sitemap().map((item) => item.url)
    for (const voorbeeld of voorbeelden) {
      expect(urls.some((url) => url.endsWith(voorbeeldPad(voorbeeld.slug)))).toBe(true)
    }
  })
})

describe('overzichtspagina /voorbeeld (AFG-836)', () => {
  it('toont minstens zes bestaande voorbeelden, elk met een geldige slug', () => {
    expect(VOORBEELD_INDEX_SLUGS.length).toBeGreaterThanOrEqual(6)
    const index = getVoorbeeldIndex()
    // Geen enkele slug mag stilletjes wegvallen doordat hij niet bestaat.
    expect(index).toHaveLength(VOORBEELD_INDEX_SLUGS.length)
    for (const slug of VOORBEELD_INDEX_SLUGS) {
      expect(getVoorbeeld(slug)?.slug).toBe(slug)
    }
  })

  it('zet bronmeting van=voorbeeldindex op elke link naar een voorbeeld', () => {
    for (const slug of VOORBEELD_INDEX_SLUGS) {
      const pad = voorbeeldIndexPad(slug)
      expect(pad).toBe(`/voorbeeld/${slug}?van=voorbeeldindex`)
    }
  })

  it('staat zelf ook in de sitemap', () => {
    const urls = sitemap().map((item) => item.url)
    expect(urls.some((url) => url.endsWith('/voorbeeld'))).toBe(true)
  })
})
