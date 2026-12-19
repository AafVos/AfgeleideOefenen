import type { ProgressStatus } from '@/lib/supabase/types'

export const MASTERY_THRESHOLD = 3

// =====================================================================
// Normalisatie (sectie 5.3)
// =====================================================================
/**
 * Woorden die een leerling achter een getal mag zetten.
 * Gesorteerd op lengte, anders blijft van `seconden` een losse `n` over.
 */
const EENHEID_WOORDEN = [
  'millimeters',
  'millimeter',
  'centimeters',
  'centimeter',
  'kilometers',
  'kilometer',
  'milligrammen',
  'kilogrammen',
  'milligram',
  'kilogram',
  'seconden',
  'seconde',
  'minuten',
  'minuut',
  'grammen',
  'celsius',
  'kubieke',
  'graden',
  'procent',
  'maanden',
  'meters',
  'meter',
  'liters',
  'liter',
  'weken',
  'dagen',
  'dozen',
  'stuks',
  'gram',
  'euro',
  'uren',
  'kilo',
  'maand',
  'week',
  'doos',
  'uur',
  'dag',
  'stuk',
].sort((a, b) => b.length - a.length || a.localeCompare(b))

const EENHEID_WOORD = EENHEID_WOORDEN.join('|')

/**
 * Eenheid achter een getal, zoals `2 seconden`, `5 meter per seconde`,
 * `5 meter per seconde per seconde` of `12 euro`.
 * `per` of `/` mag tussen de woorden, en `graden Celsius` mag aan elkaar
 * (de spaties zijn dan al weg).
 * `m/s` staat apart: een losse `m` is geen eenheid, zodat `2m` blijft `2m`.
 */
const EENHEID_ACHTER_GETAL = new RegExp(
  `(?:(?:${EENHEID_WOORD})(?:(?:per|/)?(?:${EENHEID_WOORD}))*|m/s(?:\\^2|²|2)?)\\.?$`,
)

/**
 * Zet LaTeX in een opgeslagen antwoord om naar wat een leerling typt.
 * `\tfrac{1}{2}` wordt `(1/2)`, `\pi` wordt `pi`, en `(1/4)pi` wordt `pi/4`.
 * Alleen een breuk van losse cijfers, zodat een andere formule heel blijft.
 */
function latexNaarTypwijze(s: string): string {
  return s
    .replace(/\\pi\b/g, 'pi')
    .replace(/\\(?:t|d)?frac\{(\d+)\}\{(\d+)\}/g, '($1/$2)')
    .replace(/\(1\/(\d+)\)pi(?![a-z0-9^])/g, 'pi/$1')
}

/**
 * Haalt een eenheid achter het antwoord weg.
 * Alleen als er een cijfer direct voor staat, of de constante `e`
 * (`20/e liter`). Zo verliest `2x` geen letter en blijft `parameter` heel.
 */
function haalEenheidWeg(s: string): string {
  const gevonden = EENHEID_ACHTER_GETAL.exec(s)
  if (!gevonden || gevonden.index === 0) return s
  const ervoor = s[gevonden.index - 1]
  const daarvoor = gevonden.index >= 2 ? s[gevonden.index - 2] : ''
  const nietEenLetter = /[^a-z]/.test(ervoor)
  const losseE = ervoor === 'e' && (gevonden.index === 1 || /[^a-z]/.test(daarvoor))
  if (!nietEenLetter && !losseE) return s
  return s.slice(0, gevonden.index)
}

const KAAL_GETAL = /^\d+(\.\d+)?$/

/**
 * Een kaal monomiaal: een los getal, een los `x`, of één coëfficiënt direct
 * tegen een `x` (met eventueel een macht) aan, zoals `3`, `x`, `3x`, `2x^-3`.
 * Dat telt als één factor: er zit geen apart vermenigvuldigteken in.
 */
const KAAL_MONOMIAAL = /^(\d+(\.\d+)?)?(x(\^-?\d+)?)?$/

function isMonomiaal(s: string): boolean {
  return s !== '' && KAAL_MONOMIAAL.test(s)
}

/** Functienamen die de site kent als één aanroep, zoals `sqrt(...)` of `ln(...)`. */
const FUNCTIENAMEN = ['sqrt', 'ln', 'log', 'sin', 'cos', 'tan']

/**
 * Of `s` in zijn geheel precies één functieaanroep is (niets ervoor, niets
 * erachter), zoals `sqrt(x^2+4)`. `2sqrt(x)` of `xln(2)` zijn dat niet: daar
 * staat nog een losse factor vóór de aanroep.
 */
function isFunctieAanroep(s: string): boolean {
  for (const naam of FUNCTIENAMEN) {
    if (!s.startsWith(`${naam}(`)) continue
    let diepte = 0
    for (let i = naam.length; i < s.length; i++) {
      if (s[i] === '(') diepte++
      else if (s[i] === ')') {
        diepte--
        if (diepte === 0) return i === s.length - 1
      }
    }
    return false
  }
  return false
}

/**
 * Of `s` precies één haakjesgroep is, eventueel met een macht erachter:
 * `(x+4)`, `(3x-1)^2`. Dat telt als één factor; staat er nog iets voor of
 * achter, dan is het een vermenigvuldiging en niet één factor.
 */
function isHaakjesFactor(s: string): boolean {
  if (s[0] !== '(') return false
  let diepte = 0
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') diepte++
    else if (s[i] === ')') {
      diepte--
      if (diepte === 0) {
        const achter = s.slice(i + 1)
        return achter === '' || /^\^-?\d+(\.\d+)?$/.test(achter)
      }
    }
  }
  return false
}

/**
 * Eén factor, zonder een los vermenigvuldigteken erin: een kaal monomiaal,
 * precies één functieaanroep, of precies één haakjesgroep. Alleen dan mogen
 * de haakjes om een noemer weg (zie `haalNoemerHaakjesWeg`).
 */
function isEnkeleFactor(s: string): boolean {
  return isMonomiaal(s) || isFunctieAanroep(s) || isHaakjesFactor(s)
}

/**
 * Een getypt maalteken (`*` of `·`) houden we tijdens het normaliseren even
 * apart. Het verdwijnt daarna, maar zolang het er staat weet
 * `zetNoemerHaakjes` dat de leerling daar zelf een grens heeft gezet.
 */
const MAAL = '\u0001'

/** De positie net achter de haakjesgroep die op `start` opent, of 0. */
function haakjesEinde(s: string, start: number): number {
  if (s[start] !== '(') return 0
  let diepte = 0
  for (let i = start; i < s.length; i++) {
    if (s[i] === '(') diepte++
    else if (s[i] === ')') {
      diepte--
      if (diepte === 0) return i + 1
    }
  }
  return 0
}

/**
 * De lengte van één hele factor vooraan `s`: een getal, een letter, een
 * functieaanroep met eigen haakjes of een haakjesgroep, elk met een
 * eventuele macht erachter. Geeft 0 als er geen hele factor staat.
 */
function factorLengte(s: string): number {
  const getal = /^\d+(?:\.\d+)?/.exec(s)
  const naam = FUNCTIENAMEN.find((n) => s.startsWith(`${n}(`))
  let i = 0
  if (getal) i = getal[0].length
  else if (naam) i = haakjesEinde(s, naam.length)
  else if (s[0] === '(') i = haakjesEinde(s, 0)
  else if (/^[a-z]/.test(s)) i = 1
  if (i === 0) return 0
  const macht = /^\^-?\d+(?:\.\d+)?/.exec(s.slice(i))
  return macht ? i + macht[0].length : i
}

/** Tekens waar een noemer zonder haakjes op ophoudt. */
const NOEMER_EINDE = ['', '+', '-', MAAL, '×']

/**
 * Zet haakjes om een noemer die de leerling zonder haakjes typte, zodat hij
 * hetzelfde betekent als het opgeslagen antwoord: `1/xln(2)` wordt
 * `1/(xln(2))` en `3/2sqrt(3x+1)` wordt `3/(2sqrt(3x+1))` (AFG-1173). Dat is
 * ook wat de invoerregel toont (zie `toLatexPreview` in input.ts).
 *
 * Drie grenzen houden de volgorde van bewerkingen heel. De noemer bestaat
 * alleen uit hele factoren; hij stopt bij de eerste plus of min; en hij stopt
 * bij een maalteken — wie `1/x*ln(2)` typt, zet de `ln(2)` zelf buiten de
 * breuk. Die ene factor krijgt dan toch haakjes, zodat de grens zichtbaar
 * blijft als het maalteken straks weg is.
 */
function zetNoemerHaakjes(s: string): string {
  let uit = ''
  let i = 0
  while (i < s.length) {
    if (s[i] !== '/' || s[i + 1] === '(') {
      uit += s[i]
      i++
      continue
    }
    let eind = i + 1
    let factoren = 0
    for (;;) {
      const lengte = factorLengte(s.slice(eind))
      if (lengte === 0) break
      eind += lengte
      factoren++
    }
    const erachter = s[eind] ?? ''
    const maalteken = erachter === MAAL || erachter === '×'
    if (factoren === 0 || !NOEMER_EINDE.includes(erachter) || (factoren === 1 && !maalteken)) {
      uit += s[i]
      i++
      continue
    }
    uit += `/(${s.slice(i + 1, eind)})`
    i = eind
  }
  return uit
}

/**
 * Haalt de haakjes weg die de breukknop om een noemer van één factor zet:
 * `6/(x^4)` wordt `6/x^4`, `(2x+2)/(sqrt(2x^2+4x))` wordt
 * `(2x+2)/sqrt(2x^2+4x)`. De teller blijft zoals hij is.
 *
 * Twee voorwaarden houden de volgorde van bewerkingen heel (AFG-1087):
 * de noemer bestaat uit precies één factor — bij `2sqrt(x)` of `x ln(2)`
 * blijven de haakjes dus staan — en de term houdt daar op. Komt er nog een
 * factor achter (`(1)/(2)cos(x)`), dan zouden de haakjes gaan schuiven.
 */
function haalNoemerHaakjesWeg(s: string): string {
  let uit = ''
  let i = 0
  while (i < s.length) {
    if (s[i] !== '/' || s[i + 1] !== '(') {
      uit += s[i]
      i++
      continue
    }
    let diepte = 0
    let sluit = -1
    for (let j = i + 1; j < s.length; j++) {
      if (s[j] === '(') diepte++
      else if (s[j] === ')') {
        diepte--
        if (diepte === 0) {
          sluit = j
          break
        }
      }
    }
    const noemer = sluit === -1 ? '' : s.slice(i + 2, sluit)
    const na = sluit === s.length - 1 ? '' : s[sluit + 1]
    const eindeVanTerm = na === '' || na === '+' || na === '-'
    if (sluit === -1 || !noemer || !isEnkeleFactor(noemer) || !eindeVanTerm) {
      uit += s[i]
      i++
      continue
    }
    uit += `/${noemer}`
    i = sluit + 1
  }
  return uit
}

/**
 * De noemer direct achter een deelstreep. Staat hij tussen haakjes, dan is
 * dat precies die groep: bij `/(2)x` is de noemer `2` en is de `x` een losse
 * factor erachter. Zonder haakjes loopt de noemer tot het eind van de term,
 * zoals de site `1/2x` ook als één breuk toont: bij `/3x` is dat `3x`.
 */
function noemerAchterStreep(achter: string): string {
  if (achter[0] === '(') {
    let diepte = 0
    for (let i = 0; i < achter.length; i++) {
      if (achter[i] === '(') diepte++
      else if (achter[i] === ')') {
        diepte--
        if (diepte === 0) return achter.slice(1, i)
      }
    }
    return achter
  }
  let diepte = 0
  for (let i = 0; i < achter.length; i++) {
    if (achter[i] === '(') diepte++
    else if (achter[i] === ')') diepte--
    else if (diepte === 0 && (achter[i] === '+' || achter[i] === '-')) {
      if (achter[i - 1] !== '^') return achter.slice(0, i)
    }
  }
  return achter
}

/**
 * Haalt haakjes om een teller weg die uit één factor bestaat, ook als er
 * achter de noemer nog iets staat: `(14)/(x+4)^2` is hetzelfde als
 * `14/(x+4)^2`, en `(1)/(2sqrt(x))` hetzelfde als `1/(2sqrt(x))`. De noemer
 * houdt zijn eigen haakjes, dus de volgorde van bewerkingen verandert niet
 * (AFG-1087).
 *
 * Twee gevallen blijven staan: een kale getalbreuk zoals `(3)/(2)` — die
 * blijft bewust ongelijk aan `3/2` zonder answer_alternatives (zie
 * engine.test.ts) — en haakjes waar een letter, cijfer of sluithaakje vóór
 * staat: daar betekenen ze een vermenigvuldiging (`2(3)/(x)`).
 */
function haalTellerHaakjesWeg(s: string): string {
  let uit = ''
  let i = 0
  while (i < s.length) {
    if (s[i] !== '(') {
      uit += s[i]
      i++
      continue
    }
    let diepte = 0
    let sluit = -1
    for (let j = i; j < s.length; j++) {
      if (s[j] === '(') diepte++
      else if (s[j] === ')') {
        diepte--
        if (diepte === 0) {
          sluit = j
          break
        }
      }
    }
    if (sluit === -1) {
      uit += s.slice(i)
      break
    }
    const inhoud = s.slice(i + 1, sluit)
    const achter = s.slice(sluit + 1)
    const ervoor = i === 0 ? '' : s[i - 1]
    const magWeg =
      !/[a-z0-9)]/.test(ervoor) &&
      achter[0] === '/' &&
      isEnkeleFactor(inhoud) &&
      !(KAAL_GETAL.test(inhoud) && KAAL_GETAL.test(noemerAchterStreep(achter.slice(1))))
    uit += magWeg ? inhoud : `(${haalTellerHaakjesWeg(inhoud)})`
    i = sluit + 1
  }
  return uit
}

export function normalizeAnswer(raw: string): string {
  const zonderOpmaak = raw
    .toLowerCase()
    .replace(/\s+/g, '')
    // Het unicode-teken π is hetzelfde als pi en \pi.
    .replace(/π/g, 'pi')
    // x², x³ en x⁴ zijn dezelfde macht als x^2, x^3 en x^4.
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    // Een maal-teken tussen twee cijfers is een vermenigvuldiging.
    // 2*4, 2·4 en 2\cdot4 worden 2×4, en zijn dus niet hetzelfde als 24.
    // Naast een letter mag het teken wel weg: 3*x is 3x.
    .replace(/(\d)(?:\*|·|\\cdot)(?=\d)/g, '$1×')
    // De rest van de maaltekens verdwijnt verderop; eerst leest
    // `zetNoemerHaakjes` ze nog als grens van een noemer (AFG-1173).
    .replace(/[*·]/g, MAAL)
    // ^(5), ^(-1), ^(-0,5), ^(x) → ^5, ^-1, ^-0,5, ^x — alleen simpele
    // exponenten, zodat bv. e^(x+1) niet gelijk wordt aan e^x+1
    .replace(/\^\((-?\d+(?:[.,]\d+)?|-?[a-z])\)/g, '^$1')
    .replace(/x\^1\b/g, 'x')
    .replace(/\+-/g, '-')
    .replace(/−/g, '-')
    .replace(/\u2212/g, '-')
    // Een komma tussen twee cijfers is hetzelfde scheidingsteken als een punt.
    // Zo zijn 0,2 en 0.2 gelijk, en ook 1,8x^2 en 1.8x^2. 0,33 wordt 0.33
    // en blijft ongelijk aan 1/3: we ronden niet af naar een breuk.
    .replace(/(\d),(?=\d)/g, '$1.')
    // Verhaaltje, lijn of kromme: de leerling typt soms het voorvoegsel of de eenheid mee.
    // Het opgeslagen antwoord blijft het kale getal of de kale uitdrukking.
    // Een andere termvolgorde staat hieronder.
    .replace(/^[txhy]=/, '')
  const metNoemerHaakjes = zetNoemerHaakjes(
    haalEenheidWeg(latexNaarTypwijze(zonderOpmaak)),
  )
  return haalTellerHaakjesWeg(
    haalNoemerHaakjesWeg(metNoemerHaakjes.replaceAll(MAAL, '')),
  )
}

/**
 * Of elke `(` in `s` een eigen `)` heeft (en andersom), ongeacht of de
 * uitdrukking verder wiskundig klopt. Voorkomt dat een antwoord met een
 * haakje te weinig als alternatieve schrijfwijze wordt opgeslagen (AFG-1088:
 * Gemini keurde zulke antwoorden soms goed, waarna ze als rommel in
 * answer_alternatives bleven staan).
 */
export function haakjesKloppen(s: string): boolean {
  let diepte = 0
  for (const ch of s) {
    if (ch === '(') diepte++
    else if (ch === ')') {
      diepte--
      if (diepte < 0) return false
    }
  }
  return diepte === 0
}

/**
 * Een breuk als kleinste gehele teller en noemer, noemer altijd positief.
 * Komt de som buiten de veilige gehele getallen, dan is de breuk onbruikbaar.
 */
type Breuk = { n: number; d: number }

function ggd(a: number, b: number): number {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y !== 0) {
    const rest = x % y
    x = y
    y = rest
  }
  return x || 1
}

function breuk(n: number, d = 1): Breuk | null {
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || d === 0) return null
  if (d < 0) {
    n = -n
    d = -d
  }
  const deler = ggd(n, d)
  return { n: n / deler, d: d / deler }
}

function telBreuk(a: Breuk, b: Breuk): Breuk | null {
  return breuk(a.n * b.d + b.n * a.d, a.d * b.d)
}

function keerBreuk(a: Breuk, k: number): Breuk | null {
  return breuk(a.n * k, a.d)
}

function breukSleutel(a: Breuk): string {
  return a.d === 1 ? String(a.n) : `${a.n}/${a.d}`
}

const NUL: Breuk = { n: 0, d: 1 }

/** Een positief getal: geheel, komma of een breuk a/b. Geen afronding. */
function leesGetal(s: string): Breuk | null {
  if (s.length > 24) return null
  const alsBreuk = /^(\d+)\/(\d+)$/.exec(s)
  if (alsBreuk) {
    if (alsBreuk[1].length > 12 || alsBreuk[2].length > 12) return null
    return breuk(Number(alsBreuk[1]), Number(alsBreuk[2]))
  }
  const decimaal = /^(\d+)(?:[.,](\d+))?$/.exec(s)
  if (!decimaal || decimaal[1].length > 12) return null
  if (!decimaal[2]) return breuk(Number(decimaal[1]))
  if (decimaal[2].length > 6) return null
  const schaal = 10 ** decimaal[2].length
  return breuk(Number(decimaal[1]) * schaal + Number(decimaal[2]), schaal)
}

type Lijnstuk = { soort: 'x' | 'c' | 'pi'; waarde: Breuk }

function stuk(soort: Lijnstuk['soort'], waarde: Breuk | null): Lijnstuk | null {
  return waarde ? { soort, waarde } : null
}

/** `(+2)` en `(-2,5)` : het teken hoort bij het getal, niet bij de term ernaast. */
function metTeken(ruw: string): Breuk | null {
  const negatief = ruw.startsWith('-')
  const waarde = leesGetal(ruw.replace(/^[+-]/, ''))
  return waarde ? keerBreuk(waarde, negatief ? -1 : 1) : null
}

/**
 * Eén term van een lijn: `2x`, `x/3`, `1/2`, `pi`, `(1)/(2)x`.
 * `5/2x` slaan we over: de site toont dat als een breuk met `2x` onder de streep.
 */
function leesTerm(body: string): Lijnstuk | null {
  if (body === 'x') return { soort: 'x', waarde: { n: 1, d: 1 } }
  if (body === 'pi') return { soort: 'pi', waarde: { n: 1, d: 1 } }
  if (/^\d+\/\d+x$/.test(body)) return null

  const haakjesX = /^\((\d+)\)\/\((\d+)\)x$|^\((\d+)\/(\d+)\)x$/.exec(body)
  if (haakjesX) {
    return stuk('x', breuk(Number(haakjesX[1] ?? haakjesX[3]), Number(haakjesX[2] ?? haakjesX[4])))
  }
  const haakjesGetalX = /^\(([+-]?\d+(?:[.,]\d+)?)\)x$/.exec(body)
  if (haakjesGetalX) return stuk('x', metTeken(haakjesGetalX[1]))

  const xDoor = /^(?:(\d+(?:[.,]\d+)?)x|x\/(\d+)|(\d+)x\/(\d+))$/.exec(body)
  if (xDoor) {
    const waarde = xDoor[1]
      ? leesGetal(xDoor[1])
      : xDoor[2]
        ? breuk(1, Number(xDoor[2]))
        : breuk(Number(xDoor[3]), Number(xDoor[4]))
    return stuk('x', waarde)
  }

  const piDoor = /^(?:(\d+(?:[.,]\d+)?)pi|pi\/(\d+)|(\d+)pi\/(\d+))$/.exec(body)
  if (piDoor) {
    const waarde = piDoor[1]
      ? leesGetal(piDoor[1])
      : piDoor[2]
        ? breuk(1, Number(piDoor[2]))
        : breuk(Number(piDoor[3]), Number(piDoor[4]))
    return stuk('pi', waarde)
  }

  const haakjesBreuk = /^\((\d+)\)\/\((\d+)\)$|^\((\d+)\/(\d+)\)$/.exec(body)
  if (haakjesBreuk) {
    return stuk(
      'c',
      breuk(Number(haakjesBreuk[1] ?? haakjesBreuk[3]), Number(haakjesBreuk[2] ?? haakjesBreuk[4])),
    )
  }
  const haakjesGetal = /^\(([+-]?\d+(?:[.,]\d+)?)\)$/.exec(body)
  if (haakjesGetal) return stuk('c', metTeken(haakjesGetal[1]))

  return stuk('c', leesGetal(body))
}

function haalBuitensteHaakjesWeg(s: string): string {
  let huidig = s
  for (let keer = 0; keer < 3; keer++) {
    if (huidig.length < 2 || huidig[0] !== '(' || huidig[huidig.length - 1] !== ')') break
    let diepte = 0
    let sluitOpHetEind = true
    for (let i = 0; i < huidig.length; i++) {
      if (huidig[i] === '(') diepte++
      else if (huidig[i] === ')') diepte--
      if (diepte === 0 && i < huidig.length - 1) {
        sluitOpHetEind = false
        break
      }
    }
    if (!sluitOpHetEind || diepte !== 0) break
    huidig = huidig.slice(1, -1)
  }
  return huidig
}

/**
 * Sleutel van een rechte lijn ax + b + c·π.
 * Zelfde lijn, andere schrijfwijze (`2x - 1` en `-1 + 2x`) krijgt dezelfde
 * sleutel. Geen lijn (een macht, een andere letter, haakjes die nog iets
 * vermenigvuldigen) geeft null: dan blijft de gewone tekstvergelijking.
 */
function lijnSleutel(genormaliseerd: string): string | null {
  const s = haalBuitensteHaakjesWeg(genormaliseerd.replace(/\\pi/g, 'pi'))
  // Een macht of een tweede =-teken is geen kale lijn. Haakjes mogen nog,
  // maar alleen om een factor zoals (1)/(2)x; andere haakjes leest leesTerm niet.
  if (/[\^=]/.test(s) || s === '') return null

  const termen: Array<{ teken: 1 | -1; body: string }> = []
  let i = 0
  let teken: 1 | -1 = 1
  if (s[0] === '+') i = 1
  else if (s[0] === '-') {
    teken = -1
    i = 1
  }
  if (i >= s.length) return null
  while (i < s.length) {
    let j = i
    let diepte = 0
    while (j < s.length) {
      const tekenNu = s[j]
      if (tekenNu === '(') diepte++
      else if (tekenNu === ')') diepte--
      if (diepte < 0) return null
      if (diepte === 0 && (tekenNu === '+' || tekenNu === '-')) break
      j++
    }
    const body = s.slice(i, j)
    if (!body) return null
    termen.push({ teken, body })
    if (j >= s.length) break
    teken = s[j] === '-' ? -1 : 1
    i = j + 1
    if (i >= s.length) return null
  }

  let x = NUL
  let constant = NUL
  let pi = NUL
  let zagX = false
  for (const term of termen) {
    const gelezen = leesTerm(term.body)
    if (!gelezen) return null
    const deel = keerBreuk(gelezen.waarde, term.teken)
    if (!deel) return null
    if (gelezen.soort === 'x') {
      zagX = true
      const som = telBreuk(x, deel)
      if (!som) return null
      x = som
    } else if (gelezen.soort === 'pi') {
      const som = telBreuk(pi, deel)
      if (!som) return null
      pi = som
    } else {
      const som = telBreuk(constant, deel)
      if (!som) return null
      constant = som
    }
  }
  if (!zagX) return null
  return `x=${breukSleutel(x)};pi=${breukSleutel(pi)};c=${breukSleutel(constant)}`
}

function zelfdeLijn(a: string, b: string): boolean {
  const links = lijnSleutel(a)
  return links !== null && links === lijnSleutel(b)
}

type MachtTerm = { macht: number; coeff: Breuk }

function metMacht(coeff: Breuk | null, macht: number): MachtTerm | null {
  if (!coeff || !Number.isInteger(macht) || macht < -12 || macht > 12) return null
  return { coeff, macht }
}

/**
 * Eén term van een veelterm, zonder het teken ervoor.
 * `2x^3`, `(1/2)x^3`, `x^3/2`, `3x/2`, `8`, en een negatieve macht zoals
 * `x^-2` of `1/x^2` (dezelfde macht, andere schrijfwijze).
 * `1/2x^2` slaan we over: dat toont de site als een breuk met `2x^2` onder de streep.
 */
function leesOngetekendeMacht(body: string): MachtTerm | null {
  if (/^\d+\/\d+x/.test(body)) return null

  const getalOverXMacht = /^(\d+(?:\.\d+)?)\/x(?:\^(-?\d+))?$/.exec(body)
  if (getalOverXMacht) {
    return metMacht(leesGetal(getalOverXMacht[1]), -(getalOverXMacht[2] ? Number(getalOverXMacht[2]) : 1))
  }

  const gedeeldeMacht = /^\((-?)x\^(-?\d+)\)\/(\d+)$/.exec(body)
  if (gedeeldeMacht) {
    return metMacht(
      breuk(gedeeldeMacht[1] === '-' ? -1 : 1, Number(gedeeldeMacht[3])),
      Number(gedeeldeMacht[2]),
    )
  }

  const breukX = /^\((-?\d+)\/(-?\d+)\)x(?:\^(-?\d+))?$/.exec(body)
  if (breukX) {
    return metMacht(breuk(Number(breukX[1]), Number(breukX[2])), breukX[3] ? Number(breukX[3]) : 1)
  }

  const breukKnopX = /^\((-?\d+)\)\/\((-?\d+)\)x(?:\^(-?\d+))?$/.exec(body)
  if (breukKnopX) {
    return metMacht(
      breuk(Number(breukKnopX[1]), Number(breukKnopX[2])),
      breukKnopX[3] ? Number(breukKnopX[3]) : 1,
    )
  }

  const breukConstant = /^\((-?\d+)\/(-?\d+)\)$/.exec(body)
  if (breukConstant) return metMacht(breuk(Number(breukConstant[1]), Number(breukConstant[2])), 0)

  const breukKnopConstant = /^\((-?\d+)\)\/\((-?\d+)\)$/.exec(body)
  if (breukKnopConstant) {
    return metMacht(breuk(Number(breukKnopConstant[1]), Number(breukKnopConstant[2])), 0)
  }

  const haakjesX = /^\((-?\d+(?:\.\d+)?)\)x(?:\^(-?\d+))?$/.exec(body)
  if (haakjesX) {
    return metMacht(metTeken(haakjesX[1]), haakjesX[2] ? Number(haakjesX[2]) : 1)
  }

  const factorMacht = /^(\d+(?:\.\d+)?)\(x\^(-?\d+)\)$/.exec(body)
  if (factorMacht) return metMacht(leesGetal(factorMacht[1]), Number(factorMacht[2]))

  const getalX = /^(\d+(?:\.\d+)?)x(?:\^(-?\d+))?(?:\/(\d+))?$/.exec(body)
  if (getalX) {
    const basis = leesGetal(getalX[1])
    const noemer = getalX[3] ? Number(getalX[3]) : 1
    const coeff = basis && noemer !== 0 ? breuk(basis.n, basis.d * noemer) : null
    return metMacht(coeff, getalX[2] ? Number(getalX[2]) : 1)
  }

  const alleenX = /^x(?:\^(-?\d+))?(?:\/(\d+))?$/.exec(body)
  if (alleenX) {
    const noemer = alleenX[2] ? Number(alleenX[2]) : 1
    return metMacht(noemer === 0 ? null : breuk(1, noemer), alleenX[1] ? Number(alleenX[1]) : 1)
  }

  const breukLos = /^(\d+)\/(\d+)$/.exec(body)
  if (breukLos) return metMacht(breuk(Number(breukLos[1]), Number(breukLos[2])), 0)

  const getal = /^(\d+(?:\.\d+)?)$/.exec(body)
  if (getal) return metMacht(leesGetal(getal[1]), 0)

  return null
}

function leesMachtTerm(ruw: string): MachtTerm | null {
  let body = ruw
  let teken: 1 | -1 = 1
  for (let keer = 0; keer < 4; keer++) {
    const zonder = haalBuitensteHaakjesWeg(body)
    if (zonder !== body) {
      body = zonder
      continue
    }
    if (body.startsWith('+')) {
      body = body.slice(1)
      continue
    }
    if (body.startsWith('-')) {
      teken = teken === 1 ? -1 : 1
      body = body.slice(1)
      continue
    }
    break
  }
  if (!body) return null
  const gelezen = leesOngetekendeMacht(body)
  if (!gelezen) return null
  const coeff = keerBreuk(gelezen.coeff, teken)
  if (!coeff) return null
  return { macht: gelezen.macht, coeff }
}

/**
 * Splitst een som in termen. Een minteken in een exponent, zoals `x^-2`,
 * hoort bij de macht en is geen nieuw termteken.
 */
function veeltermTermen(s: string): Array<{ teken: 1 | -1; body: string }> | null {
  const termen: Array<{ teken: 1 | -1; body: string }> = []
  let i = 0
  let teken: 1 | -1 = 1
  if (s[0] === '+') i = 1
  else if (s[0] === '-') {
    teken = -1
    i = 1
  }
  if (i >= s.length) return null

  while (i < s.length) {
    let j = i
    let diepte = 0
    while (j < s.length) {
      const tekenNu = s[j]
      if (tekenNu === '(') {
        diepte++
        j++
        continue
      }
      if (tekenNu === ')') {
        diepte--
        if (diepte < 0) return null
        j++
        continue
      }
      if (tekenNu === '^' && diepte === 0) {
        if (s[j + 1] === '(') {
          j++
          continue
        }
        let k = j + 1
        if (s[k] === '+' || s[k] === '-') k++
        if (!/\d/.test(s[k] ?? '')) return null
        while (k < s.length && /\d/.test(s[k])) k++
        j = k
        continue
      }
      if (diepte === 0 && (tekenNu === '+' || tekenNu === '-')) break
      j++
    }
    if (diepte !== 0) return null
    const body = s.slice(i, j)
    if (!body) return null
    termen.push({ teken, body })
    if (j >= s.length) break
    teken = s[j] === '-' ? -1 : 1
    i = j + 1
    if (i >= s.length) return null
  }
  return termen
}

/**
 * Sleutel van een veelterm in x, zoals `-x^2 + 8` en `8 - x^2`.
 * Zelfde veelterm, andere schrijfwijze, krijgt dezelfde sleutel.
 * Een lijn, een andere letter, of haakjes die nog een som vermenigvuldigen,
 * geeft null: dan blijft de gewone tekstvergelijking.
 */
function veeltermSleutel(genormaliseerd: string): string | null {
  const s = haalBuitensteHaakjesWeg(genormaliseerd)
  if (!s.includes('^') || /[^x0-9+\-().^/]/.test(s)) return null

  const termen = veeltermTermen(s)
  if (!termen) return null

  const coeffs = new Map<number, Breuk>()
  for (const term of termen) {
    const gelezen = leesMachtTerm(term.body)
    if (!gelezen) return null
    const deel = keerBreuk(gelezen.coeff, term.teken)
    if (!deel) return null
    const som = telBreuk(coeffs.get(gelezen.macht) ?? NUL, deel)
    if (!som) return null
    coeffs.set(gelezen.macht, som)
  }

  const delen: string[] = []
  let heeftGeldigeMacht = false
  for (const macht of [...coeffs.keys()].sort((a, b) => b - a)) {
    const coeff = coeffs.get(macht)
    if (!coeff || coeff.n === 0) continue
    // Macht 2 of hoger, of een negatieve macht (`x^-2`, `1/x^2`), hoort hier thuis.
    // Macht 0 of 1 alleen is een lijn of een kaal getal, en die heeft zijn eigen sleutel.
    if (macht >= 2 || macht < 0) heeftGeldigeMacht = true
    delen.push(`${macht}=${breukSleutel(coeff)}`)
  }
  if (!heeftGeldigeMacht) return null
  return delen.join(';')
}

function zelfdeVeelterm(a: string, b: string): boolean {
  const links = veeltermSleutel(a)
  return links !== null && links === veeltermSleutel(b)
}

/**
 * Herkent een factor of monomiaal vooraan een tekst: `2x`, `x^-2`, `5/2`,
 * `x/3`. Een kale breuk zonder x (`5/2`) mag alleen de hele factor zijn:
 * `5/2x` toont de site als 5/(2x), niet als (5/2)x (zie de test "5/2x - 1"
 * vs "2,5x - 1"), dus die lezen we hier niet uit elkaar.
 */
function leesMonomiaal(s: string): { tekst: string; macht: number; coeff: Breuk } | null {
  const metX = /^(\d+(?:\.\d+)?)?x(?:\^(-?\d+))?(?:\/(\d+))?/.exec(s)
  if (metX && metX[0]) {
    const basis = metX[1] ? leesGetal(metX[1]) : breuk(1, 1)
    const noemer = metX[3] ? Number(metX[3]) : 1
    if (!basis || noemer === 0) return null
    const coeff = breuk(basis.n, basis.d * noemer)
    if (!coeff) return null
    return { tekst: metX[0], macht: metX[2] ? Number(metX[2]) : 1, coeff }
  }
  const zonderX = /^(\d+(?:\.\d+)?)(?:\/(\d+))?/.exec(s)
  if (zonderX && zonderX[0]) {
    if (zonderX[2] && zonderX[0].length < s.length) return null
    const basis = leesGetal(zonderX[1])
    const noemer = zonderX[2] ? Number(zonderX[2]) : 1
    if (!basis || noemer === 0) return null
    const coeff = breuk(basis.n, basis.d * noemer)
    if (!coeff) return null
    return { tekst: zonderX[0], macht: 0, coeff }
  }
  return null
}

/** Splitst een term (zonder top-level + of -) in factoren: `2x(x+4)` → `['2x', '(x+4)']`. */
function leesFactoren(body: string): string[] | null {
  const factoren: string[] = []
  let i = 0
  while (i < body.length) {
    if (body[i] === '(') {
      let diepte = 0
      let j = i
      while (j < body.length) {
        if (body[j] === '(') diepte++
        else if (body[j] === ')') diepte--
        j++
        if (diepte === 0) break
      }
      if (diepte !== 0) return null
      factoren.push(body.slice(i, j))
      i = j
      continue
    }
    const monomiaal = leesMonomiaal(body.slice(i))
    if (!monomiaal) return null
    factoren.push(monomiaal.tekst)
    i += monomiaal.tekst.length
  }
  return factoren.length ? factoren : null
}

function kanoniekeMonomiaal({ macht, coeff }: { macht: number; coeff: Breuk }): string {
  if (coeff.n === 1 && coeff.d === 1 && macht !== 0) return macht === 1 ? 'x' : `x^${macht}`
  const coeffTekst = breukSleutel(coeff)
  if (macht === 0) return coeffTekst
  return macht === 1 ? `${coeffTekst}x` : `${coeffTekst}x^${macht}`
}

/**
 * Sleutel van een som van producten, ongevoelig voor de volgorde van termen
 * én de volgorde van factoren binnen een product (`2x(x+4)` en `(x+4)*2x`
 * krijgen dezelfde sleutel), en een factor die precies 1 is mag weg
 * (`1(x^2-2)` wordt hetzelfde als `(x^2-2)`). Dit rekent geen haakjes uit:
 * `2(x-1)` blijft iets anders dan `2x-2`, want dat is uitrekenen, geen
 * herschikken. Komt een term niet overeen met dit patroon, dan is de sleutel
 * null en blijft de gewone vergelijking (of `zelfdeVeelterm`) gelden.
 */
function kanoniekeSom(s: string): string | null {
  const termen = veeltermTermen(s)
  if (!termen) return null
  const kanoniekeTermen: string[] = []
  for (const term of termen) {
    const factoren = leesFactoren(term.body)
    if (!factoren) return null
    const kanoniekeFactoren: Array<string | null> = factoren.map((f) => {
      if (f[0] === '(') {
        const binnen = kanoniekeSom(f.slice(1, -1))
        return binnen === null ? null : `(${binnen})`
      }
      const monomiaal = leesMonomiaal(f)
      return monomiaal ? kanoniekeMonomiaal(monomiaal) : null
    })
    if (kanoniekeFactoren.some((f) => f === null)) return null
    const zonderEen = (kanoniekeFactoren as string[]).filter((f) => f !== '1')
    const finaal = zonderEen.length ? zonderEen : ['1']
    finaal.sort()
    kanoniekeTermen.push(`${term.teken === -1 ? '-' : '+'}${finaal.join('*')}`)
  }
  kanoniekeTermen.sort()
  return kanoniekeTermen.join('')
}

function productSomSleutel(genormaliseerd: string): string | null {
  const s = haalBuitensteHaakjesWeg(genormaliseerd)
  if (s === '' || /[^x0-9+\-().^/]/.test(s)) return null
  return kanoniekeSom(s)
}

function zelfdeProductSom(a: string, b: string): boolean {
  const links = productSomSleutel(a)
  return links !== null && links === productSomSleutel(b)
}

export function answersMatch(
  student: string,
  correct: string,
  alternatives: string[] = [],
): boolean {
  const norm = normalizeAnswer(student)
  const goed = normalizeAnswer(correct)
  const gelijk = (andere: string) =>
    norm === andere ||
    zelfdeLijn(norm, andere) ||
    zelfdeVeelterm(norm, andere) ||
    zelfdeProductSom(norm, andere)
  if (gelijk(goed)) return true
  return alternatives.some((alt) => gelijk(normalizeAnswer(alt)))
}

// =====================================================================
// Voortgangsregel bij een goed antwoord
// =====================================================================
type ProgressAfterCorrect = {
  correct_streak: number
  status: ProgressStatus
  mastered: boolean
}

/**
 * Bij een goed antwoord gaat de reeks één omhoog; een cluster is beheerst
 * zodra de reeks MASTERY_THRESHOLD haalt (drie goed achter elkaar). Een
 * cluster dat al beheerst is, blijft dat.
 */
export function progressAfterCorrect(
  currentStreak: number,
): ProgressAfterCorrect {
  const correct_streak = currentStreak + 1
  const mastered = correct_streak >= MASTERY_THRESHOLD
  return {
    correct_streak,
    status: mastered ? 'mastered' : 'in_progress',
    mastered,
  }
}

// =====================================================================
// Voortgangsregel bij een fout antwoord
// =====================================================================
type ProgressAfterIncorrect = {
  correct_streak: number
  status: ProgressStatus
}

/**
 * Bij een fout antwoord gaat de reeks meteen terug naar 0: de leerling moet
 * opnieuw MASTERY_THRESHOLD keer goed achter elkaar halen. Een cluster dat al
 * beheerst is, houdt zijn reeks én zijn status — één misser tijdens het
 * herhalen mag "beheerst" niet afpakken.
 *
 * "Meteen" betekent: op het moment dat het antwoord echt fout blijkt, dus ná
 * de AI-controle.
 */
export function progressAfterIncorrect(
  currentStatus: ProgressStatus,
  currentStreak: number,
): ProgressAfterIncorrect {
  if (currentStatus === 'mastered') {
    return { correct_streak: currentStreak, status: 'mastered' }
  }
  return { correct_streak: 0, status: 'in_progress' }
}

// =====================================================================
// Tijd per opgave
// =====================================================================

/**
 * Langer dan een uur op één opgave is geen denkwerk meer, maar een tabblad
 * dat open bleef staan. Alles daarboven wordt hierop afgekapt.
 */
export const MAX_TIME_SPENT_SEC = 60 * 60

/**
 * De tijd die de browser meestuurt, klaargemaakt voor de database: hele
 * seconden, nooit negatief, nooit langer dan een uur. Niets, NaN of oneindig
 * wordt leeg — liever geen meting dan een verzonnen meting.
 */
export function cleanTimeSpentSec(raw: number | null | undefined): number | null {
  if (raw == null || !Number.isFinite(raw)) return null
  return Math.min(Math.max(Math.round(raw), 0), MAX_TIME_SPENT_SEC)
}
