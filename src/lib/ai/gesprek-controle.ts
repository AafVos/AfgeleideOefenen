/**
 * De controles op de uitgaande tekst van het gesprek (AFG-1163, deel C).
 *
 * Een belofte in de systeeminstructie is geen garantie: een model dat honderd
 * keer netjes doet, doet het de honderdeneerste keer anders. Daarom gaat elke
 * tekst die de bot teruggeeft hier eerst langs, voordat een leerling hem ziet.
 * Valt hij af, dan krijgt de leerling niet "er ging iets mis" maar gewoon de
 * tekst van de trede die hij aan de beurt was — die is uitgeschreven en
 * nagerekend door de Vakdidacticus en kan dus niet fout zijn.
 *
 * Drie controles, van goedkoop naar duur:
 *
 * 1. **Antwoordlek** — staat het goede antwoord erin, letterlijk of alleen
 *    anders opgeschreven?
 * 2. **Verkeerde letters** — $u$, $v$ en $w$ bestaan hier niet (regelboek 8).
 * 3. **Een beweerde afgeleide** — elke $f'(x) = \ldots$ in de tekst wordt
 *    nagerekend. Komt hij niet overeen met een afgeleide die we vooraf
 *    hebben vastgesteld, dan gaat hij niet naar de leerling. Ook niet als hij
 *    toevallig klopt: wat de bot zelf uitrekent is voorzeggen.
 */

import { normalizeAnswer } from '@/lib/practice/engine'

import {
  controleerBeweerdeAfgeleide,
  controleerNumeriekeEquivalentie,
} from './numerieke-controle'

export type ControleUitslag =
  | { ok: true }
  | { ok: false; reden: 'antwoordlek' | 'verkeerde-letters' | 'rekent-zelf' }

/**
 * Een afgeleide die wél in de tekst mag staan: die van de voorbeeldsom, die
 * de Vakdidacticus heeft uitgeschreven en die wij zelf narekenen.
 */
export type ToegestaneAfgeleide = {
  functie: string
  afgeleide: string
}

/** `u(x)`, `v'`, `w(t)`, … — nooit, ook niet bij de kettingregel. */
const VERBODEN_LETTERS = /\b[uvw]\s*(?:'|\^\{?\\prime|\((?:\s*[a-z]\s*)\))/i

/**
 * Een bewering "de afgeleide van iets is dit": een functienaam met een accent,
 * haakjes eromheen en een isgelijkteken. De rechterkant loopt tot het einde
 * van de regel of tot het einde van de wiskunde ($).
 */
const AFGELEIDE_BEWERING = /([a-z])\s*(?:'|\\prime)\s*\(\s*[a-z]\s*\)\s*=([^$\n]+)/gi

/** LaTeX-opmaak die niets aan de waarde verandert, weg vóór het narekenen. */
function kaalMaken(expressie: string): string {
  return expressie
    .replace(/\\(?:left|right|!|,|;|:)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.,]$/, '')
}

/**
 * Elk los stuk wiskunde in de tekst: alles tussen dollartekens, en daarbinnen
 * elk stuk van een ketting met isgelijktekens afzonderlijk. Zo valt het
 * antwoord ook op als het achter een `f'(x) =` verstopt zit.
 */
function wiskundeStukken(tekst: string): string[] {
  const stukken: string[] = []
  for (const match of tekst.matchAll(/\$([^$]+)\$/g)) {
    for (const deel of match[1].split('=')) {
      const kaal = kaalMaken(deel)
      if (kaal) stukken.push(kaal)
    }
  }
  return stukken
}

/**
 * Staat het goede antwoord in de tekst, al dan niet anders opgeschreven?
 *
 * Eerst narekenend: elk stuk wiskunde in de tekst wordt met het antwoord
 * vergeleken op waarde. Zo valt $\dfrac{7}{(x+5)^2}$ net zo goed op als
 * $7(x+5)^{-2}$ — een lek is een lek, hoe het er ook staat.
 *
 * Daarna nog letterlijk, voor een antwoord dat niet na te rekenen is (een
 * tijdstip uit een verhaaltje bijvoorbeeld).
 */
export function lektHetAntwoord(
  tekst: string,
  antwoord: string,
  alternatieven: string[] = [],
): boolean {
  const antwoorden = [antwoord, ...alternatieven]
    .map((a) => (a ?? '').trim())
    .filter(Boolean)
  if (antwoorden.length === 0) return false

  for (const stuk of wiskundeStukken(tekst)) {
    for (const a of antwoorden) {
      if (controleerNumeriekeEquivalentie(stuk, a) === 'gelijk') return true
    }
  }

  const kaal = normalizeAnswer(tekst)
  return antwoorden
    .map((a) => normalizeAnswer(a))
    // Een antwoord als "3" of "2x" is te kort om zo een lek te zijn: dat komt
    // in elke zin over wiskunde wel ergens voor, en dan zou de bot nooit meer
    // iets mogen zeggen.
    .filter((a) => a.length >= 4)
    .some((a) => kaal.includes(a))
}

/**
 * Elke beweerde afgeleide in de tekst narekenen.
 *
 * Een bewering is alleen goed als hij hoort bij een functie die we vooraf
 * kennen (de voorbeeldsom) én numeriek klopt. Elk stuk van een ketting
 * (`f'(x) = A = B = C`) wordt afzonderlijk nagerekend, zodat een foute laatste
 * stap niet meeglipt achter een goede eerste.
 */
export function beweringenKloppen(
  tekst: string,
  toegestaan: ToegestaneAfgeleide[],
): boolean {
  for (const match of tekst.matchAll(AFGELEIDE_BEWERING)) {
    const stukken = match[2].split('=').map(kaalMaken).filter(Boolean)
    if (stukken.length === 0) return false

    for (const stuk of stukken) {
      const klopt = toegestaan.some(
        (t) => controleerBeweerdeAfgeleide(t.functie, stuk) === 'gelijk',
      )
      if (!klopt) return false
    }
  }
  return true
}

/**
 * De volledige controle. `{ ok: false }` betekent: deze tekst gaat niet naar
 * de leerling, geef hem de vaste tekst van zijn trede.
 */
export function controleerUitgaandeTekst(input: {
  tekst: string
  antwoord: string
  alternatieven?: string[]
  toegestaneAfgeleiden?: ToegestaneAfgeleide[]
}): ControleUitslag {
  if (lektHetAntwoord(input.tekst, input.antwoord, input.alternatieven)) {
    return { ok: false, reden: 'antwoordlek' }
  }
  if (VERBODEN_LETTERS.test(input.tekst)) {
    return { ok: false, reden: 'verkeerde-letters' }
  }
  if (!beweringenKloppen(input.tekst, input.toegestaneAfgeleiden ?? [])) {
    return { ok: false, reden: 'rekent-zelf' }
  }
  return { ok: true }
}
