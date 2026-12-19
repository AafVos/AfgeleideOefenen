/**
 * Hulpfuncties rond de antwoord-input.
 *
 * Letterlijke kopie van `src/lib/practice/input.ts` in de hoofdmap (de
 * site): pure functies zonder DOM- of Node-afhankelijkheden, dus zonder
 * risico om hier opnieuw te schrijven. Blijft de site-versie, dan blijft
 * deze ook bijwerken — zie `mobiel/AGENTS.md`/README voor waarom de app geen
 * code uit `src/` kan importeren (eigen `package.json`, eigen build).
 */

/**
 * Converteer de getypte notatie (bv. `12x^2` of `(1/2)x^(-1/2)`) naar LaTeX
 * zodat we een live-preview kunnen tonen. Dit is een ruwe converter — hoeft
 * niet alle gevallen perfect te vangen, alleen de dagelijkse wiskundige input.
 *
 * Regels:
 *   a^b           → a^{b}
 *   a^(…)         → a^{…}
 *   sqrt(…)       → \sqrt{…}
 *   (a)/(b)       → \dfrac{a}{b}
 *   a/b           → \dfrac{a}{b}   (alleen als a en b simpele tokens zijn)
 *   *  , ·         → \cdot
 *   pi            → \pi
 */
export function toLatexPreview(raw: string): string {
  if (!raw.trim()) return ''
  let s = raw

  // sqrt(...) en √ notatie
  s = replaceFunctionCall(s, 'sqrt', (inner) => `\\sqrt{${inner}}`)
  s = s.replace(/√\(([^()]*)\)/g, '\\sqrt{$1}')
  s = s.replace(/√([A-Za-z0-9]+)/g, '\\sqrt{$1}')

  // Ontbrekend grondtal: de macht-knop zet "^()" neer vóórdat er een
  // grondtal getypt is. Staat er niets (geldigs) direct vóór de "^" —
  // geen cijfer, letter of sluithaakje — zet dan een placeholder-vakje
  // als grondtal neer. Anders verdwijnt die ontbrekende "^(" stilletjes
  // en lijkt bv. "^(4)" gewoon op "4".
  s = s.replace(/(?<![A-Za-z0-9)\]}])\^\(\s*([^()]+?)\s*\)/g, '\\square^{$1}')
  // a^(...) — pakt groepen tussen haakjes, ook met negatief teken en /
  s = s.replace(/\^\(\s*([^()]+?)\s*\)/g, '^{$1}')
  // a^token — losse exponent zonder haakjes (1 of meer cijfers/letters of -
  //  gevolgd door cijfers/letters), met dezelfde controle op het grondtal
  s = s.replace(/(?<![A-Za-z0-9)\]}])\^(-?[A-Za-z0-9]+)/g, '\\square^{$1}')
  s = s.replace(/\^(-?[A-Za-z0-9]+)/g, '^{$1}')

  // Onaffe machten: laat een placeholder-vakje zien zodat de preview niet
  // breekt terwijl je nog typt. Ontbreekt ook hier het grondtal, dan komt
  // er aan beide kanten van de "^" een vakje.
  //   x^()      → x^{□}       ^()      → □^{□}
  //   x^(-1     → x^{-1□}     ^(-1     → □^{-1□}   (haakje nog niet gesloten)
  //   x^        → x^{□}       ^        → □^{□}
  s = s.replace(/(?<![A-Za-z0-9)\]}])\^\(\s*\)/g, '\\square^{\\square}')
  s = s.replace(/\^\(\s*\)/g, '^{\\square}')
  s = s.replace(/(?<![A-Za-z0-9)\]}])\^\(\s*([^()]*)$/g, '\\square^{$1\\square}')
  s = s.replace(/\^\(\s*([^()]*)$/g, '^{$1\\square}')
  s = s.replace(/(?<![A-Za-z0-9)\]}])\^(?=$|[^{])/g, '\\square^{\\square}')
  s = s.replace(/\^(?=$|[^{])/g, '^{\\square}')

  // (num)/(den) → \dfrac{...}{...} — lege groepen krijgen een placeholder-
  // vakje zodat je bij het typen alvast de breukvorm ziet
  s = s.replace(/\(([^()]*)\)\s*\/\s*\(([^()]*)\)/g, (_m, a: string, b: string) =>
    `\\dfrac{${a.trim() || '\\square'}}{${b.trim() || '\\square'}}`,
  )
  // num/den zonder haakjes: de noemer is alles wat er als impliciet product
  // achter de streep staat
  s = kaleBreuken(s)

  // pi → \pi. Een cijfer ervoor (`2pi`) is geen woordgrens, dus die
  // telt niet als begin van het woord.
  s = s.replace(/(?<![A-Za-z])pi\b/g, '\\pi')

  // * en · naar \cdot
  s = s.replace(/\*|·/g, '\\cdot ')

  return s
}

/** Het teken direct vóór een kale teller mag niets anders zijn dan dit. */
const VOOR_TELLER = /[\s(+\-*/=,]/
/** Het teken direct achter een kale noemer mag niets anders zijn dan dit. */
const NA_NOEMER = /[\s)+\-*/=,]/

/**
 * De positie net achter de groep die op `start` opent, of 0 als die groep
 * niet netjes sluit.
 */
function groepEinde(s: string, start: number, open: string, sluit: string): number {
  if (s[start] !== open) return 0
  let diepte = 0
  for (let i = start; i < s.length; i++) {
    if (s[i] === open) diepte++
    else if (s[i] === sluit) {
      diepte--
      if (diepte === 0) return i + 1
    }
  }
  return 0
}

/**
 * De lengte van één hele factor vooraan `s`: een reeks cijfers en letters,
 * een `\sqrt{…}`, een vakje, of een haakjesgroep — elk met een eventuele
 * macht `^{…}` erachter. Geeft 0 als er geen hele factor staat.
 */
function factorLengte(s: string): number {
  let i = 0
  if (s.startsWith('\\sqrt')) i = groepEinde(s, '\\sqrt'.length, '{', '}')
  else if (s.startsWith('\\square')) i = '\\square'.length
  else if (s[0] === '(') i = groepEinde(s, 0, '(', ')')
  else i = /^[A-Za-z0-9.]+/.exec(s)?.[0].length ?? 0
  if (i === 0) return 0
  const metMacht = s[i] === '^' ? groepEinde(s, i + 1, '{', '}') : 0
  return metMacht || i
}

/**
 * De lengte van de noemer achter een deelstreep zonder haakjes: zoveel hele
 * factoren achter elkaar als er staan. De noemer stopt dus bij een maalteken,
 * bij een plus of min, en aan het eind van de term — precies zoals het
 * nakijken het leest (AFG-1173, zie `normalizeAnswer` in engine.ts).
 */
function noemerLengte(s: string): number {
  let i = 0
  while (i < s.length) {
    const lengte = factorLengte(s.slice(i))
    if (lengte === 0) break
    i += lengte
  }
  return i
}

/**
 * Maakt van `a/b` een `\dfrac{a}{b}` zolang de teller één simpel token is en
 * de noemer uit hele factoren bestaat. `1/xln(2)` wordt zo
 * `\dfrac{1}{xln(2)}`; `1/x*ln(2)` houdt de `ln(2)` buiten de breuk.
 */
function kaleBreuken(s: string): string {
  let uit = ''
  let i = 0
  while (i < s.length) {
    if (s[i] !== '/' || s[i + 1] === '(') {
      uit += s[i]
      i++
      continue
    }
    const token = /[A-Za-z0-9.]+$/.exec(uit)?.[0]
    const voorToken = token ? uit.length - token.length - 1 : -1
    const metMin =
      token !== undefined &&
      uit[voorToken] === '-' &&
      (voorToken === 0 || VOOR_TELLER.test(uit[voorToken - 1]))
    const teller = token === undefined ? undefined : metMin ? `-${token}` : token
    const voor = uit[metMin ? voorToken - 1 : voorToken]
    const lengte = noemerLengte(s.slice(i + 1))
    const na = s[i + 1 + lengte]
    if (
      teller === undefined ||
      (voor !== undefined && !VOOR_TELLER.test(voor)) ||
      lengte === 0 ||
      (na !== undefined && !NA_NOEMER.test(na))
    ) {
      uit += s[i]
      i++
      continue
    }
    const noemer = s.slice(i + 1, i + 1 + lengte)
    uit = uit.slice(0, uit.length - teller.length) + `\\dfrac{${teller}}{${noemer}}`
    i += 1 + lengte
  }
  return uit
}

/**
 * Zoekt `name(...)` en vervangt door replacement(inhoud-tussen-haakjes).
 * Ondersteunt geneste haakjes, ook een geneste aanroep van dezelfde functie
 * (bv. `sqrt(sqrt(x))`) — de inhoud wordt eerst zelf verwerkt voordat hij in
 * de replacement gaat.
 */
function replaceFunctionCall(
  input: string,
  name: string,
  replacement: (inner: string) => string,
): string {
  // Een cijfer ervoor hoort erbij: `2sqrt(x)` is 2·√x. Een letter ervoor
  // niet — dan is het een langer woord en geen aanroep.
  const re = new RegExp(`(?<![A-Za-z])${name}\\(`)

  let out = ''
  let i = 0
  while (i < input.length) {
    const match = re.exec(input.slice(i))
    if (!match) {
      out += input.slice(i)
      break
    }
    const idx = i + match.index
    out += input.slice(i, idx)
    let j = idx + match[0].length
    const start = j
    let depth = 1
    while (j < input.length && depth > 0) {
      const ch = input[j]
      if (ch === '(') depth++
      else if (ch === ')') {
        depth--
        if (depth === 0) break
      }
      j++
    }
    const inner = input.slice(start, j)
    out += replacement(replaceFunctionCall(inner, name, replacement))
    i = j + 1
  }
  return out
}

/**
 * Hulp voor het math-toetsenbord: voeg een tekst in op de huidige cursor-
 * positie van een input, en geef de nieuwe waarde + cursor-positie terug.
 */
export function insertAtCursor(
  current: string,
  selectionStart: number,
  selectionEnd: number,
  insert: string,
): { value: string; caret: number } {
  const before = current.slice(0, selectionStart)
  const after = current.slice(selectionEnd)
  const caretMarker = insert.indexOf('|')
  if (caretMarker >= 0) {
    const clean = insert.slice(0, caretMarker) + insert.slice(caretMarker + 1)
    return {
      value: before + clean + after,
      caret: before.length + caretMarker,
    }
  }
  return {
    value: before + insert + after,
    caret: before.length + insert.length,
  }
}
