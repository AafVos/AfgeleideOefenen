import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { answersMatch } from './engine'

/**
 * Migratie 0097: vervolg op 0084/0085. Negen vragen hadden nog een
 * letterlijke \cdot in `answer` (niet in latex_answer, dat blijft LaTeX).
 * Vijf daarvan (kwadraat_van_polynoom #1-5) hadden daarnaast geen enkele
 * answer_alternatives, dus elke andere schrijfwijze dan de kapotte LaTeX-vorm
 * zelf werd fout gerekend.
 */
const MIGRATIE = 'supabase/migrations/0097_kwadraat_van_polynoom_cdot_niet_typeklaar.sql'

type Vraag = {
  naam: string
  antwoord: string
  alternatieven: string[]
  /** De schrijfwijzen die een leerling kan typen en die goed horen te zijn. */
  goed: string[]
}

const vragen: Vraag[] = [
  {
    naam: 'h2_productregel kwadraat_van_polynoom #1',
    antwoord: '2*2(2x - 5)',
    alternatieven: ['4(2x - 5)', '8x - 20'],
    goed: ['2*2(2x-5)', '4(2x-5)', '8x-20', '8x - 20'],
  },
  {
    naam: 'h2_productregel kwadraat_van_polynoom #2',
    antwoord: '2*3(3x + 1)',
    alternatieven: ['6(3x + 1)', '18x + 6'],
    goed: ['2*3(3x+1)', '6(3x+1)', '18x+6'],
  },
  {
    naam: 'h2_productregel kwadraat_van_polynoom #3',
    antwoord: '2*9x^2(3x^3 - 1)',
    alternatieven: ['18x^2(3x^3 - 1)', '54x^5 - 18x^2'],
    goed: ['2*9x^2(3x^3-1)', '18x^2(3x^3-1)', '54x^5-18x^2'],
  },
  {
    naam: 'h2_productregel kwadraat_van_polynoom #4',
    antwoord: '2*6x(3x^2 - 4)',
    alternatieven: ['12x(3x^2 - 4)', '36x^3 - 48x'],
    goed: ['2*6x(3x^2-4)', '12x(3x^2-4)', '36x^3-48x'],
  },
  {
    naam: 'h2_productregel kwadraat_van_polynoom #5',
    antwoord: '-2*6q(3q^2 - 2)',
    alternatieven: ['-12q(3q^2 - 2)', '-36q^3 + 24q'],
    goed: ['-2*6q(3q^2-2)', '-12q(3q^2-2)', '-36q^3+24q'],
  },
  {
    naam: 'h2_productregel kwadraat_van_polynoom #7',
    antwoord: '2*4(4x - 3)',
    alternatieven: ['8(4x - 3)', '32x - 24'],
    goed: ['2*4(4x-3)', '8(4x-3)', '32x-24'],
  },
  {
    naam: 'h2_quotientregel polynoom_breuk #3',
    antwoord: '(3x^2(2x^2 + 1) - x^3*4x)/(2x^2 + 1)^2',
    alternatieven: ['(2x^4 + 3x^2)/(2x^2 + 1)^2'],
    goed: ['(3x^2(2x^2+1)-x^3*4x)/(2x^2+1)^2', '(2x^4+3x^2)/(2x^2+1)^2'],
  },
  {
    naam: 'h2_quotientregel polynoom_breuk #4',
    antwoord: '(4x^3(x^2 + 1) - x^4*2x)/(x^2 + 1)^2',
    alternatieven: ['(2x^5 + 4x^3)/(x^2 + 1)^2'],
    goed: ['(4x^3(x^2+1)-x^4*2x)/(x^2+1)^2', '(2x^5+4x^3)/(x^2+1)^2'],
  },
  {
    naam: 'h9_logaritmes basis_gx_glog #5',
    antwoord: '2*3^(2x-1) ln(3)',
    alternatieven: [],
    goed: ['2*3^(2x-1)ln(3)', '2*3^(2x-1) ln(3)'],
  },
]

describe('migratie 0097: kwadraat_van_polynoom / polynoom_breuk / basis_gx_glog \\cdot weg', () => {
  it.each(vragen)('$naam: geen \\ meer in answer/answer_alternatives', (vraag) => {
    const alles = [vraag.antwoord, ...vraag.alternatieven].join('|')
    expect(alles).not.toMatch(/\\/)
  })

  it.each(vragen)('$naam: gangbare schrijfwijzen worden goedgerekend', (vraag) => {
    for (const vorm of vraag.goed) {
      expect(answersMatch(vorm, vraag.antwoord, vraag.alternatieven), vorm).toBe(true)
    }
  })

  it('de migratie schrijft voor elke vraag de nieuwe vorm weg', () => {
    const sql = readFileSync(MIGRATIE, 'utf8')
    for (const vraag of vragen) {
      expect(sql, `${vraag.naam}: ${vraag.antwoord}`).toContain(vraag.antwoord)
      for (const alt of vraag.alternatieven) {
        expect(sql, `${vraag.naam}: ${alt}`).toContain(alt)
      }
    }
  })

  it('basis_gx_glog #5: zonder scheidingsteken zou "2 3" de verkeerde "23" worden', () => {
    // Dit is precies waarom \cdot hier een * wordt in plaats van gewoon weg:
    // haal je het scheidingsteken helemaal weg, dan smelten "2" en "3^..."
    // samen tot het getal 23 zodra normalizeAnswer de spaties weghaalt.
    expect(answersMatch('2*3^(2x-1) ln(3)', '2*3^(2x-1) ln(3)', [])).toBe(true)
    expect(answersMatch('23^(2x-1) ln(3)', '2*3^(2x-1) ln(3)', [])).toBe(false)
  })
})
