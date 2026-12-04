/**
 * Bewaakt de "letterlijke kopie"-afspraak tussen `mobiel/` en de site: zie
 * de kopbeschrijving van `mobiel/src/lib/practice/input.ts` en
 * `mobiel/src/lib/practice/rich-math.ts`. `mobiel/` heeft een eigen
 * `package.json` en eigen bouw, en kan dus geen code uit `src/` importeren —
 * maar deze test leest beide kanten alleen als platte tekst, dus dat raakt
 * dit niet. Ontdekt deze test een verschil, dan is de mobiele kopie niet
 * bijgewerkt na een wijziging aan de site-versie (zie AFG-1078, gevonden bij
 * AFG-1076: de mobiele kopie van `input.ts` miste een hele toevoeging).
 *
 * `mobiel/`'s eigen `npm test` draait niet mee in de controle op een pull
 * request (geen job ervoor in `.github/workflows/controle.yml`), dus deze
 * waarborg hoort in de hoofdrepo thuis: hij draait mee in `npm test`, dat al
 * een verplichte stap is ("Rekenregels").
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

function lezen(relatiefPad: string): string {
  return readFileSync(path.join(process.cwd(), relatiefPad), 'utf8')
}

/** Verwijdert het eerste `/** ... *\/`-commentaarblok bovenaan een bestand. */
function zonderKopcommentaar(inhoud: string): string {
  return inhoud.replace(/^\/\*\*[\s\S]*?\*\/\n*/, '')
}

/**
 * Pakt `function naam(...) { ... }` (met optioneel `export` ervoor) eruit,
 * via simpele haakjes-telling. Werkt hier omdat geen van deze functies een
 * `{` of `}` in een string-literal heeft.
 */
function functieblok(inhoud: string, naam: string): string {
  const match = inhoud.match(new RegExp(`(?:export )?function ${naam}\\([^)]*\\)[^{]*\\{`))
  if (!match || match.index === undefined) {
    throw new Error(`functie ${naam} niet gevonden`)
  }
  const start = match.index
  let diepte = 0
  let i = start
  for (; i < inhoud.length; i++) {
    if (inhoud[i] === '{') diepte++
    else if (inhoud[i] === '}') {
      diepte--
      if (diepte === 0) {
        i++
        break
      }
    }
  }
  return inhoud.slice(start, i).trim()
}

/** Pakt `type Naam = ... ` eruit tot de eerstvolgende lege regel. */
function typeblok(inhoud: string, naam: string): string {
  const match = inhoud.match(new RegExp(`(?:export )?type ${naam} =[\\s\\S]*?\\n\\n`))
  if (!match) {
    throw new Error(`type ${naam} niet gevonden`)
  }
  return match[0].trim()
}

describe('mobiel/ blijft in de pas met zijn "letterlijke kopie"-bronbestand', () => {
  it('mobiel/src/lib/practice/input.ts is een letterlijke kopie van src/lib/practice/input.ts', () => {
    const site = zonderKopcommentaar(lezen('src/lib/practice/input.ts'))
    const mobiel = zonderKopcommentaar(lezen('mobiel/src/lib/practice/input.ts'))

    expect(mobiel).toBe(site)
  })

  it('mobiel/src/lib/practice/rich-math.ts is een letterlijke kopie van de tokenizer in src/components/math.tsx', () => {
    const site = lezen('src/components/math.tsx')
    const mobiel = lezen('mobiel/src/lib/practice/rich-math.ts')

    // De mobiele kopie geeft de type en functie andere namen (MathToken /
    // tokenizeRichMath in plaats van Token / tokenize) om op zichzelf te
    // kunnen staan. Normaliseer de site-namen naar die van mobiel voor de
    // vergelijking.
    const siteType = typeblok(site, 'Token')
      .replace('type Token', 'export type MathToken')
      .replace(/\bToken\b/g, 'MathToken')
    const siteFunctie = functieblok(site, 'tokenize')
      .replace('function tokenize', 'export function tokenizeRichMath')
      .replace(/\bToken\b/g, 'MathToken')

    const mobielType = typeblok(mobiel, 'MathToken')
    const mobielFunctie = functieblok(mobiel, 'tokenizeRichMath')

    expect(mobielType).toBe(siteType)
    expect(mobielFunctie).toBe(siteFunctie)
  })
})
