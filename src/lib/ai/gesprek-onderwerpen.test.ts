import { describe, expect, it } from 'vitest'

import {
  GESPREK_ONDERWERPEN,
  onderwerpVoorSoort,
  voorbeeldVoorSom,
} from './gesprek-onderwerpen'
import { controleerBeweerdeAfgeleide } from './numerieke-controle'

/**
 * De voorbeeldsommen zijn het enige stuk nieuwe wiskunde dat een leerling van
 * de bot te zien krijgt. Ze zijn nagerekend door de Vakdidacticus — en hier
 * nog een keer, los daarvan, door de code zelf.
 */
describe('de voorbeeldsommen kloppen', () => {
  for (const onderwerp of GESPREK_ONDERWERPEN) {
    for (const voorbeeld of onderwerp.voorbeelden) {
      it(`${onderwerp.slug}: de afgeleide van ${voorbeeld.functie} is ${voorbeeld.afgeleide}`, () => {
        expect(controleerBeweerdeAfgeleide(voorbeeld.functie, voorbeeld.afgeleide)).toBe(
          'gelijk',
        )
      })
    }
  }
})

describe('de letters', () => {
  // Regelboek 8: functies heten f, g en h. Nooit u, v of w — ook niet in een
  // voorbeeld, en ook niet bij de kettingregel.
  const alleTekst = GESPREK_ONDERWERPEN.flatMap((o) => [
    o.naam,
    o.diagnose,
    o.trede1,
    o.trede2,
    o.trede4,
    o.letOp,
    ...o.voorbeelden.map((v) => v.tekst),
  ]).join('\n')

  it('gebruikt nergens u, v of w als functienaam', () => {
    expect(alleTekst).not.toMatch(/\b[uvw]\s*(?:'|\((?:\s*[a-z]\s*)\))/i)
  })

  it('noemt bij de kettingregel buitenkant en kern', () => {
    const logaritmes = GESPREK_ONDERWERPEN.find((o) => o.slug === 'basis_gx_glog')
    expect(logaritmes?.voorbeelden[0].tekst).toContain('buitenkant')
    expect(logaritmes?.voorbeelden[0].tekst).toContain('kern')
  })
})

describe('onderwerpVoorSoort', () => {
  it('kent de drie onderwerpen met de laagste score', () => {
    expect(onderwerpVoorSoort('basis_gx_glog')?.slug).toBe('basis_gx_glog')
    expect(onderwerpVoorSoort('twee_polynomen')?.slug).toBe('twee_polynomen')
    expect(onderwerpVoorSoort('eenvoudige_breuk')?.slug).toBe('eenvoudige_breuk')
  })

  it('geeft niets terug voor een soort som waar nog geen inhoud voor is', () => {
    expect(onderwerpVoorSoort('ketting_lineair')).toBeNull()
    expect(onderwerpVoorSoort(null)).toBeNull()
    expect(onderwerpVoorSoort(undefined)).toBeNull()
  })
})

describe('voorbeeldVoorSom', () => {
  const logaritmes = GESPREK_ONDERWERPEN.find((o) => o.slug === 'basis_gx_glog')!

  it('pakt bij een machtvorm het voorbeeld met de e-macht', () => {
    expect(voorbeeldVoorSom(logaritmes, 'f(x) = 2^{x}').functie).toBe('4^x')
  })

  it('pakt bij een logaritme het voorbeeld met de breuk', () => {
    expect(voorbeeldVoorSom(logaritmes, 'f(x) = {}^{3}\\!\\log(x)').functie).toBe(
      'ln(x)/ln(5)',
    )
  })

  it('geeft bij een onderwerp met één voorbeeld altijd datzelfde voorbeeld', () => {
    const breuk = GESPREK_ONDERWERPEN.find((o) => o.slug === 'eenvoudige_breuk')!
    expect(voorbeeldVoorSom(breuk, 'f(x) = \\frac{x-2}{x+5}').functie).toBe('(4x+3)/(x-1)')
  })
})
