/**
 * Een vangnet onder de AI-controle (AFG-1029).
 *
 * Gemini zegt soms "wiskundig correct" terwijl dat aantoonbaar niet zo is
 * (bijvoorbeeld "54^(5)-18x^(2)" in plaats van "54x^5-18x^2"). Deze module
 * rekent dat zelf na, los van Gemini: beide antwoorden worden geparsed tot
 * een rekenboom en op een paar plekken voor x ingevuld. Komt daar een ander
 * getal uit, dan kán het antwoord niet gelijk zijn — ongeacht wat de AI zegt.
 *
 * Dit is geen volledig computeralgebra-systeem: het kent geen bewijs van
 * gelijkheid, alleen een bewijs van ongelijkheid (op de gesamplede punten) of
 * "geen idee" als het antwoord niet te parsen is, een andere/extra variabele
 * gebruikt, of er te weinig punten in het domein van allebei liggen. In die
 * laatste twee gevallen blijft de AI-uitspraak gewoon staan: deze module mag
 * nooit een écht goed antwoord foutief afkeuren.
 */

type Node =
  | { type: 'num'; value: number }
  | { type: 'var'; name: string }
  | { type: 'neg'; arg: Node }
  | { type: 'bin'; op: '+' | '-' | '*' | '/'; left: Node; right: Node }
  | { type: 'pow'; base: Node; exp: Node }
  | { type: 'root'; base: Node; index: Node }
  | { type: 'call'; name: string; args: Node[] }

const FUNCTIES = [
  'arcsin',
  'arccos',
  'arctan',
  'sqrt',
  'sin',
  'cos',
  'tan',
  'log',
  'exp',
  'abs',
  'ln',
].sort((a, b) => b.length - a.length)

// =====================================================================
// Tokenizer
// =====================================================================

type Token =
  | { type: 'num'; value: number }
  | { type: 'ident'; name: string }
  | { type: 'func'; name: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' | 'rparen' | 'lbrace' | 'rbrace' | 'lbracket' | 'rbracket' }
  | { type: 'frac' }

/** Latex-commando's die geen eigen token opleveren, maar wel verwerkt worden. */
const GENEGEERDE_COMMANDOS = new Set(['left', 'right', ' ', ',', '!', ';', ':'])
const VERMENIGVULDIG_COMMANDOS = new Set(['cdot', 'times'])
const FRAC_COMMANDOS = new Set(['frac', 'dfrac', 'tfrac'])

function tokenize(raw: string): Token[] | null {
  const tokens: Token[] = []
  let i = 0
  const s = raw.trim()

  while (i < s.length) {
    const c = s[i]

    if (/\s/.test(c)) {
      i++
      continue
    }

    if (c === '\\') {
      i++
      let naam = ''
      while (i < s.length && /[a-zA-Z]/.test(s[i])) {
        naam += s[i]
        i++
      }
      const lower = naam.toLowerCase()
      if (GENEGEERDE_COMMANDOS.has(lower)) continue
      if (VERMENIGVULDIG_COMMANDOS.has(lower)) {
        tokens.push({ type: 'op', value: '*' })
        continue
      }
      if (FRAC_COMMANDOS.has(lower)) {
        tokens.push({ type: 'frac' })
        continue
      }
      if (lower === 'sqrt') {
        tokens.push({ type: 'func', name: 'sqrt' })
        continue
      }
      if (lower === 'pi') {
        tokens.push({ type: 'num', value: Math.PI })
        continue
      }
      if (FUNCTIES.includes(lower)) {
        tokens.push({ type: 'func', name: lower })
        continue
      }
      // Onbekend commando: niet te vertrouwen, we stoppen liever met "onbekend".
      return null
    }

    if (c === '²') {
      tokens.push({ type: 'op', value: '^' }, { type: 'num', value: 2 })
      i++
      continue
    }
    if (c === '³') {
      tokens.push({ type: 'op', value: '^' }, { type: 'num', value: 3 })
      i++
      continue
    }
    if (c === '⁴') {
      tokens.push({ type: 'op', value: '^' }, { type: 'num', value: 4 })
      i++
      continue
    }
    if (c === '·' || c === '×') {
      tokens.push({ type: 'op', value: '*' })
      i++
      continue
    }
    if (c === '−') {
      tokens.push({ type: 'op', value: '-' })
      i++
      continue
    }

    if (/\d/.test(c) || (c === '.' && /\d/.test(s[i + 1] ?? ''))) {
      let num = ''
      while (i < s.length && /[\d.]/.test(s[i])) {
        num += s[i]
        i++
      }
      // Een komma tussen twee cijfers is een decimaalteken.
      if (s[i] === ',' && /\d/.test(s[i + 1] ?? '')) {
        num += '.'
        i++
        while (i < s.length && /\d/.test(s[i])) {
          num += s[i]
          i++
        }
      }
      const value = Number(num)
      if (!Number.isFinite(value)) return null
      tokens.push({ type: 'num', value })
      continue
    }

    if (/[a-zA-Z]/.test(c)) {
      let woord = ''
      while (i < s.length && /[a-zA-Z]/.test(s[i])) {
        woord += s[i]
        i++
      }
      const lower = woord.toLowerCase()
      if (lower === 'pi') {
        tokens.push({ type: 'num', value: Math.PI })
        continue
      }
      if (lower === 'e') {
        tokens.push({ type: 'num', value: Math.E })
        continue
      }
      const func = FUNCTIES.find((f) => lower.startsWith(f))
      if (func && (lower === func || lower.length === func.length + 1)) {
        tokens.push({ type: 'func', name: func })
        if (lower.length > func.length) tokens.push({ type: 'ident', name: lower.slice(func.length) })
        continue
      }
      tokens.push({ type: 'ident', name: lower })
      continue
    }

    if (c === '(') {
      tokens.push({ type: 'lparen' })
      i++
      continue
    }
    if (c === ')') {
      tokens.push({ type: 'rparen' })
      i++
      continue
    }
    if (c === '{') {
      tokens.push({ type: 'lbrace' })
      i++
      continue
    }
    if (c === '}') {
      tokens.push({ type: 'rbrace' })
      i++
      continue
    }
    if (c === '[') {
      tokens.push({ type: 'lbracket' })
      i++
      continue
    }
    if (c === ']') {
      tokens.push({ type: 'rbracket' })
      i++
      continue
    }
    if (c === '+' || c === '-' || c === '*' || c === '/' || c === '^') {
      tokens.push({ type: 'op', value: c })
      i++
      continue
    }

    // Onbekend teken (bijv. een komma buiten een getal): niet te vertrouwen.
    return null
  }

  return tokens
}

// =====================================================================
// Parser (recursive descent)
// =====================================================================

/** Begint het volgende token een nieuwe factor? Gebruikt voor onzichtbare × zoals in "2x" of "(x+1)(x-1)". */
function begintFactor(token: Token | undefined): boolean {
  if (!token) return false
  return (
    token.type === 'num' ||
    token.type === 'ident' ||
    token.type === 'func' ||
    token.type === 'frac' ||
    token.type === 'lparen' ||
    token.type === 'lbrace'
  )
}

class Parser {
  tokens: Token[]
  pos = 0

  constructor(tokens: Token[]) {
    this.tokens = tokens
  }

  piek(): Token | undefined {
    return this.tokens[this.pos]
  }

  volgende(): Token | undefined {
    return this.tokens[this.pos++]
  }

  /** Verwacht een groep tussen ( ) of { }, en geeft de inhoud terug. */
  groep(): Node | null {
    const open = this.volgende()
    if (open?.type === 'lparen') {
      const inner = this.expr()
      if (!inner || this.volgende()?.type !== 'rparen') return null
      return inner
    }
    if (open?.type === 'lbrace') {
      const inner = this.expr()
      if (!inner || this.volgende()?.type !== 'rbrace') return null
      return inner
    }
    return null
  }

  /** Argument van een functie: een groep als die er is, anders één losse factor (bv. "sin x"). */
  functieArgument(): Node | null {
    const t = this.piek()
    if (t?.type === 'lparen' || t?.type === 'lbrace') return this.groep()
    return this.machtAtoom()
  }

  atoom(): Node | null {
    const t = this.piek()
    if (!t) return null

    if (t.type === 'num') {
      this.volgende()
      return { type: 'num', value: t.value }
    }
    if (t.type === 'ident') {
      this.volgende()
      return { type: 'var', name: t.name }
    }
    if (t.type === 'lparen' || t.type === 'lbrace') {
      return this.groep()
    }
    if (t.type === 'frac') {
      this.volgende()
      const boven = this.groep()
      const onder = boven ? this.groep() : null
      if (!boven || !onder) return null
      return { type: 'bin', op: '/', left: boven, right: onder }
    }
    if (t.type === 'func') {
      this.volgende()
      if (t.name === 'sqrt') {
        if (this.piek()?.type === 'lbracket') {
          this.volgende()
          const index = this.expr()
          if (!index || this.volgende()?.type !== 'rbracket') return null
          const arg = this.functieArgument()
          if (!arg) return null
          return { type: 'root', base: arg, index }
        }
        const arg = this.functieArgument()
        if (!arg) return null
        return { type: 'call', name: 'sqrt', args: [arg] }
      }
      const arg = this.functieArgument()
      if (!arg) return null
      return { type: 'call', name: t.name, args: [arg] }
    }
    return null
  }

  /** Macht bindt sterker dan een unair minteken: -x^2 is -(x^2). */
  machtAtoom(): Node | null {
    const basis = this.atoom()
    if (!basis) return null
    if (this.piek()?.type === 'op' && (this.piek() as { value: string }).value === '^') {
      this.volgende()
      const exp = this.unair()
      if (!exp) return null
      return { type: 'pow', base: basis, exp }
    }
    return basis
  }

  unair(): Node | null {
    const t = this.piek()
    if (t?.type === 'op' && t.value === '-') {
      this.volgende()
      const arg = this.unair()
      if (!arg) return null
      return { type: 'neg', arg }
    }
    if (t?.type === 'op' && t.value === '+') {
      this.volgende()
      return this.unair()
    }
    return this.machtAtoom()
  }

  /** Vermenigvuldigen/delen, inclusief onzichtbare × zoals "2x" of "(x+1)(x-1)". */
  term(): Node | null {
    let links = this.unair()
    if (!links) return null
    for (;;) {
      const t = this.piek()
      if (t?.type === 'op' && (t.value === '*' || t.value === '/')) {
        this.volgende()
        const rechts = this.unair()
        if (!rechts) return null
        links = { type: 'bin', op: t.value, left: links, right: rechts }
        continue
      }
      if (begintFactor(t)) {
        const rechts = this.unair()
        if (!rechts) return null
        links = { type: 'bin', op: '*', left: links, right: rechts }
        continue
      }
      break
    }
    return links
  }

  expr(): Node | null {
    let links = this.term()
    if (!links) return null
    for (;;) {
      const t = this.piek()
      if (t?.type === 'op' && (t.value === '+' || t.value === '-')) {
        this.volgende()
        const rechts = this.term()
        if (!rechts) return null
        links = { type: 'bin', op: t.value, left: links, right: rechts }
        continue
      }
      break
    }
    return links
  }
}

function parseExpressie(raw: string): Node | null {
  const tokens = tokenize(raw)
  if (!tokens || tokens.length === 0) return null
  const parser = new Parser(tokens)
  const node = parser.expr()
  if (!node || parser.pos !== tokens.length) return null
  return node
}

// =====================================================================
// Evalueren
// =====================================================================

function vrijeVariabelen(node: Node, verzameling: Set<string> = new Set()): Set<string> {
  switch (node.type) {
    case 'num':
      return verzameling
    case 'var':
      verzameling.add(node.name)
      return verzameling
    case 'neg':
      return vrijeVariabelen(node.arg, verzameling)
    case 'pow':
      vrijeVariabelen(node.base, verzameling)
      return vrijeVariabelen(node.exp, verzameling)
    case 'root':
      vrijeVariabelen(node.base, verzameling)
      return vrijeVariabelen(node.index, verzameling)
    case 'bin':
      vrijeVariabelen(node.left, verzameling)
      return vrijeVariabelen(node.right, verzameling)
    case 'call':
      for (const arg of node.args) vrijeVariabelen(arg, verzameling)
      return verzameling
  }
}

/** Gooit bij een waarde buiten het domein (delen door 0, wortel/logaritme van een negatief getal, …). */
function evalueer(node: Node, waarden: Record<string, number>): number {
  switch (node.type) {
    case 'num':
      return node.value
    case 'var': {
      const v = waarden[node.name]
      if (v === undefined) throw new Error(`onbekende variabele ${node.name}`)
      return v
    }
    case 'neg':
      return -evalueer(node.arg, waarden)
    case 'pow': {
      const basis = evalueer(node.base, waarden)
      const exp = evalueer(node.exp, waarden)
      const resultaat = Math.pow(basis, exp)
      if (!Number.isFinite(resultaat)) throw new Error('macht buiten domein')
      return resultaat
    }
    case 'root': {
      const basis = evalueer(node.base, waarden)
      const index = evalueer(node.index, waarden)
      if (index === 0) throw new Error('nulde-machtswortel buiten domein')
      if (basis < 0) {
        // Een oneven machtswortel van een negatief getal bestaat gewoon
        // (bijv. de derdemachtswortel van -8 is -2), maar Math.pow geeft
        // NaN bij een negatief grondtal met een niet-geheel exponent.
        if (!Number.isInteger(index) || index % 2 === 0) {
          throw new Error('machtswortel buiten domein')
        }
        return -Math.pow(-basis, 1 / index)
      }
      const resultaat = Math.pow(basis, 1 / index)
      if (!Number.isFinite(resultaat)) throw new Error('machtswortel buiten domein')
      return resultaat
    }
    case 'bin': {
      const links = evalueer(node.left, waarden)
      const rechts = evalueer(node.right, waarden)
      if (node.op === '+') return links + rechts
      if (node.op === '-') return links - rechts
      if (node.op === '*') return links * rechts
      if (rechts === 0) throw new Error('delen door nul')
      return links / rechts
    }
    case 'call': {
      const arg = evalueer(node.args[0], waarden)
      switch (node.name) {
        case 'sin':
          return Math.sin(arg)
        case 'cos':
          return Math.cos(arg)
        case 'tan':
          return Math.tan(arg)
        case 'arcsin':
          if (arg < -1 || arg > 1) throw new Error('arcsin buiten domein')
          return Math.asin(arg)
        case 'arccos':
          if (arg < -1 || arg > 1) throw new Error('arccos buiten domein')
          return Math.acos(arg)
        case 'arctan':
          return Math.atan(arg)
        case 'ln':
          if (arg <= 0) throw new Error('ln buiten domein')
          return Math.log(arg)
        case 'log':
          if (arg <= 0) throw new Error('log buiten domein')
          return Math.log10(arg)
        case 'exp':
          return Math.exp(arg)
        case 'sqrt':
          if (arg < 0) throw new Error('sqrt buiten domein')
          return Math.sqrt(arg)
        case 'abs':
          return Math.abs(arg)
        default:
          throw new Error(`onbekende functie ${node.name}`)
      }
    }
  }
}

// =====================================================================
// Vergelijken
// =====================================================================

/** Steekproefpunten: een handvol "nette" waarden, positief en negatief, geen 0 of 1. */
const STEEKPROEF = [0.6, 1.7, -0.4, 2.3, -1.8, 3.1, 0.3, -2.6]
const MIN_PUNTEN = 4
const TOLERANTIE = 1e-6

export type UitkomstVergelijking = 'gelijk' | 'ongelijk' | 'onbekend'

/**
 * Rekent na of twee antwoorden (in de typde of LaTeX-achtige notatie van deze
 * site) numeriek hetzelfde zijn. Alleen `'ongelijk'` is een harde uitspraak:
 * die mag een AI-goedkeuring overrulen. `'gelijk'` en `'onbekend'` veranderen
 * niets — dit is een vangnet tegen foute goedkeuring, geen vervanging van de
 * AI-controle.
 */
export function controleerNumeriekeEquivalentie(student: string, correct: string): UitkomstVergelijking {
  const studentBoom = parseExpressie(student)
  const correctBoom = parseExpressie(correct)
  if (!studentBoom || !correctBoom) return 'onbekend'

  const varsCorrect = vrijeVariabelen(correctBoom)
  const varsStudent = vrijeVariabelen(studentBoom)
  if (varsCorrect.size > 1) return 'onbekend'

  // Een variabele die niet in het goede antwoord voorkomt (bijv. een tikfout
  // die een onbekend woord oplevert) kán niet dezelfde uitdrukking zijn.
  for (const naam of varsStudent) {
    if (!varsCorrect.has(naam)) return 'ongelijk'
  }

  const variabele = [...varsCorrect][0]
  let geslaagd = 0
  for (const punt of STEEKPROEF) {
    const waarden = variabele ? { [variabele]: punt } : {}
    let a: number
    let b: number
    try {
      a = evalueer(studentBoom, waarden)
      b = evalueer(correctBoom, waarden)
    } catch {
      continue
    }
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue

    geslaagd++
    const marge = TOLERANTIE * Math.max(1, Math.abs(a), Math.abs(b))
    if (Math.abs(a - b) > marge) return 'ongelijk'
  }

  return geslaagd >= MIN_PUNTEN ? 'gelijk' : 'onbekend'
}

// =====================================================================
// Een beweerde afgeleide narekenen (AFG-1175)
// =====================================================================

/**
 * De stapgrootte van het symmetrische differentiequotiënt.
 *
 * Twee foutenbronnen die tegen elkaar in werken: de benadering zelf zit er
 * ongeveer $f'''(x)h^2/6$ naast (kleiner wordt beter), en het aftrekken van
 * twee bijna gelijke getallen verliest ongeveer $|f| \cdot \varepsilon / h$
 * aan precisie (kleiner wordt slechter). Rond $10^{-5}$ zijn beide ongeveer
 * $10^{-10}$ — ruim binnen de marge hieronder.
 */
const AFGELEIDE_STAP = 1e-5

/**
 * De marge is bewust ruimer dan bij `controleerNumeriekeEquivalentie`: een
 * benadering is nu eenmaal geen exacte uitkomst. Een échte rekenfout scheelt
 * een factor of een hele term en zit daar mijlenver buiten.
 */
const AFGELEIDE_TOLERANTIE = 1e-5

/**
 * Rekent na of `beweerdeAfgeleide` echt de afgeleide van `functie` is, door
 * op steekproefpunten te vergelijken met $\dfrac{f(x+h) - f(x-h)}{2h}$.
 *
 * Bedoeld voor wat de chatbot bewéért (AFG-1175): een model schrijft met
 * hetzelfde gemak een afgeleide op die er plausibel uitziet en toch niet
 * klopt. Zo'n bewering gaat nooit naar een leerling zonder dat dit `'gelijk'`
 * teruggaf.
 *
 * Net als hierboven: dit is geen computeralgebra. `'onbekend'` betekent "niet
 * na te rekenen" (niet te parsen, geen of meer dan één variabele, te weinig
 * punten binnen het domein) — en dat is hier, anders dan bij het nakijken,
 * net zo goed een reden om de tekst níét te tonen. Zie `gesprek-controle.ts`.
 */
export function controleerBeweerdeAfgeleide(
  functie: string,
  beweerdeAfgeleide: string,
): UitkomstVergelijking {
  const functieBoom = parseExpressie(functie)
  const afgeleideBoom = parseExpressie(beweerdeAfgeleide)
  if (!functieBoom || !afgeleideBoom) return 'onbekend'

  const varsFunctie = vrijeVariabelen(functieBoom)
  if (varsFunctie.size !== 1) return 'onbekend'
  const variabele = [...varsFunctie][0]

  // Een afgeleide mag een constante zijn (f(x) = 3x geeft 3), maar nooit een
  // ándere variabele bevatten dan de functie zelf.
  for (const naam of vrijeVariabelen(afgeleideBoom)) {
    if (naam !== variabele) return 'ongelijk'
  }

  let geslaagd = 0
  for (const punt of STEEKPROEF) {
    let benadering: number
    let beweerd: number
    try {
      const vooruit = evalueer(functieBoom, { [variabele]: punt + AFGELEIDE_STAP })
      const achteruit = evalueer(functieBoom, { [variabele]: punt - AFGELEIDE_STAP })
      benadering = (vooruit - achteruit) / (2 * AFGELEIDE_STAP)
      beweerd = evalueer(afgeleideBoom, { [variabele]: punt })
    } catch {
      continue
    }
    if (!Number.isFinite(benadering) || !Number.isFinite(beweerd)) continue

    geslaagd++
    const marge =
      AFGELEIDE_TOLERANTIE * Math.max(1, Math.abs(benadering), Math.abs(beweerd))
    if (Math.abs(benadering - beweerd) > marge) return 'ongelijk'
  }

  return geslaagd >= MIN_PUNTEN ? 'gelijk' : 'onbekend'
}
