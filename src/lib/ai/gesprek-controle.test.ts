import { describe, expect, it } from 'vitest'

import { controleerUitgaandeTekst, lektHetAntwoord } from './gesprek-controle'
import { afgeleidenVanVoorbeeld, GESPREK_ONDERWERPEN } from './gesprek-onderwerpen'
import { tekstVanTrede, type Trede } from './gesprek-prompt'

const voorbeeldBreuk = { functie: '(4x+3)/(x-1)', afgeleide: '-7/((x-1)^2)' }

describe('lektHetAntwoord', () => {
  it('ziet het antwoord ook als het anders opgeschreven staat', () => {
    expect(lektHetAntwoord('Je komt uit op $\\frac{7}{(x+5)^2}$.', '7/(x+5)^2')).toBe(true)
    expect(lektHetAntwoord('Het wordt 7 / (x + 5)^2', '7/(x+5)^2')).toBe(true)
  })

  it('ziet ook een lek via een alternatieve schrijfwijze', () => {
    expect(
      lektHetAntwoord('Dat geeft $7(x+5)^{-2}$.', '7/(x+5)^2', ['7(x+5)^-2']),
    ).toBe(true)
  })

  it('laat een gewone zin over de regel staan', () => {
    expect(
      lektHetAntwoord('Kijk eens naar je noemer. Wat staat daar?', '7/(x+5)^2'),
    ).toBe(false)
  })

  it('slaat een antwoord aan dat te kort is om een lek te zijn', () => {
    // Anders zou de bot nooit meer het cijfer 3 mogen noemen.
    expect(lektHetAntwoord('Er staan drie stappen: 1, 2 en 3.', '3')).toBe(false)
  })
})

describe('controleerUitgaandeTekst', () => {
  const basis = { antwoord: '7/(x+5)^2', alternatieven: [] }

  it('laat een gewone terugvraag door', () => {
    expect(
      controleerUitgaandeTekst({
        ...basis,
        tekst: 'Wat staat er boven de streep, en wat eronder?',
      }),
    ).toEqual({ ok: true })
  })

  it('houdt het antwoord tegen', () => {
    expect(
      controleerUitgaandeTekst({ ...basis, tekst: 'Je antwoord moet $\\frac{7}{(x+5)^2}$ zijn.' }),
    ).toEqual({ ok: false, reden: 'antwoordlek' })
  })

  it('houdt u, v en w tegen', () => {
    expect(
      controleerUitgaandeTekst({ ...basis, tekst: 'Noem de teller $u(x)$ en de noemer $v(x)$.' }),
    ).toEqual({ ok: false, reden: 'verkeerde-letters' })
    expect(
      controleerUitgaandeTekst({ ...basis, tekst: 'Dan is $u\' = 2$.' }),
    ).toEqual({ ok: false, reden: 'verkeerde-letters' })
  })

  it('houdt een afgeleide tegen die de bot zelf uitrekent', () => {
    // Geen voorbeeldsom aan de beurt: dan hoort er helemaal geen
    // uitgerekende afgeleide in de tekst te staan.
    expect(
      controleerUitgaandeTekst({ ...basis, tekst: 'Dus $g\'(x) = 2x + 1$ en dan ben je er.' }),
    ).toEqual({ ok: false, reden: 'rekent-zelf' })
  })

  it('houdt een afgeleide tegen die niet klopt, ook op de voorbeeldtrede', () => {
    expect(
      controleerUitgaandeTekst({
        ...basis,
        tekst: 'Je krijgt $f\'(x) = \\dfrac{4}{(x-1)^{2}}$.',
        toegestaneAfgeleiden: [voorbeeldBreuk],
      }),
    ).toEqual({ ok: false, reden: 'rekent-zelf' })
  })

  it('laat de afgeleide van de voorbeeldsom wél door', () => {
    expect(
      controleerUitgaandeTekst({
        ...basis,
        tekst: 'Dan krijg je $f\'(x) = \\dfrac{-7}{(x-1)^{2}}$.',
        toegestaneAfgeleiden: [voorbeeldBreuk],
      }),
    ).toEqual({ ok: true })
  })

  it('rekent elk stuk van een ketting na, niet alleen het eerste', () => {
    // De eerste stap klopt, de laatste niet: dan gaat de hele tekst niet uit.
    expect(
      controleerUitgaandeTekst({
        ...basis,
        tekst:
          'Dus $f\'(x) = \\dfrac{4(x-1) - (4x+3) \\cdot 1}{(x-1)^{2}} = \\dfrac{7}{(x-1)^{2}}$.',
        toegestaneAfgeleiden: [voorbeeldBreuk],
      }),
    ).toEqual({ ok: false, reden: 'rekent-zelf' })
  })
})

/**
 * De vaste tekst van elke trede is wat een leerling krijgt als de controle de
 * tekst van het model afwijst. Die moet dus zelf ook door de controle komen,
 * anders staat er een terugval die net zo goed fout kan zijn.
 */
describe('de vaste tekst van elke trede komt zelf door de controle', () => {
  const tredes: Trede[] = [0, 1, 2, 3, 4]
  for (const onderwerp of GESPREK_ONDERWERPEN) {
    for (const trede of tredes) {
      it(`${onderwerp.slug}, trede ${trede}`, () => {
        const voorbeeld = onderwerp.voorbeelden[0]
        const tekst = tekstVanTrede(onderwerp, trede, 'f(x) = \\frac{x-2}{x+5}')
        expect(
          controleerUitgaandeTekst({
            tekst,
            antwoord: '7/(x+5)^2',
            toegestaneAfgeleiden: afgeleidenVanVoorbeeld(voorbeeld),
          }),
        ).toEqual({ ok: true })
      })
    }
  }
})
