/**
 * Minimal client voor de Google Gemini REST API.
 *
 * Gebruikt geen SDK zodat we geen grote dependency nodig hebben en de
 * endpoint-URL expliciet in view blijft.
 *
 * Docs: https://ai.google.dev/api/generate-content
 */

/**
 * Welk model de extra controle gebruikt. Expliciet vastgelegd, niet via een
 * variabele: zo staat zwart op wit waar de antwoorden van leerlingen langs
 * gaan, en valt een wissel op in de geschiedenis van dit bestand.
 *
 * Stond tot 19 december 2026 op `gemini-2.5-flash`. Google heeft dat model op
 * 2 november 2026 afgeschaft; aanvragen worden sinds 1 december omgeleid naar
 * `gemini-3.5-flash-lite`. Vanaf 1 november kwam er geen enkel antwoord meer
 * terug (AFG-1162), dus vragen we dat vervangende model nu zelf aan in plaats
 * van op een omleiding te vertrouwen.
 *
 * Wissel je dit: kijk eerst op https://aistudio.google.com/docs/models of het
 * nieuwe model niet zelf al afgeschaft is, en werk deze opmerking bij.
 */
export const DEFAULT_MODEL = 'gemini-3.5-flash-lite'
const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models'

export type GeminiJsonResponse<T> =
  | { ok: true; data: T; raw: string }
  | { ok: false; error: string; raw?: string }

/** Het responseSchema dat Gemini teruggeeft, in OpenAPI-stijl. */
export type GeminiSchema = {
  type: 'OBJECT' | 'ARRAY' | 'STRING' | 'BOOLEAN' | 'NUMBER' | 'INTEGER'
  properties?: Record<string, GeminiSchema>
  items?: GeminiSchema
  required?: string[]
  description?: string
}

const HEX_ESCAPE = /^[0-9a-fA-F]{4}$/

/**
 * Verdubbel losse LaTeX-backslashes zodat `JSON.parse` er niet over struikelt.
 *
 * Gemini zet LaTeX in een JSON-tekst soms met een enkele backslash neer
 * (bijv. `\sin(4x)` in plaats van `\\sin(4x)`). `\s` is geen geldige
 * JSON-escape, dus `JSON.parse` gooit dan een fout. Erger: `\frac` is
 * toevallig wél een geldige escape (formfeed) en glipt er stilletjes doorheen.
 *
 * Alleen een echte JSON-escape blijft staan: `\"`, `\\`, `\/` en `\uXXXX`.
 * Elke andere backslash is vrijwel zeker een LaTeX-commando (`\sin`, `\frac`,
 * `\neq`, `\left`, `\{`, ...) en wordt verdubbeld. De functie is idempotent:
 * een al verdubbelde `\\sin` blijft onaangeroerd.
 */
export function repairLatexBackslashes(raw: string): string {
  let result = ''
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]
    if (ch !== '\\') {
      result += ch
      continue
    }

    const next = raw[i + 1]
    if (next === undefined) {
      result += ch
      continue
    }

    // Echte JSON-escapes ongewijzigd laten.
    if (next === '\\' || next === '"' || next === '/') {
      result += ch + next
      i++
      continue
    }
    if (next === 'u' && HEX_ESCAPE.test(raw.slice(i + 2, i + 6))) {
      result += raw.slice(i, i + 6)
      i += 5
      continue
    }

    // Al het andere is LaTeX: verdubbelen.
    result += '\\\\'
  }
  return result
}

/** De tekst van Gemini, of de reden waarom er geen tekst is. */
type GeminiTekst = { ok: true; text: string } | { ok: false; error: string }

/**
 * Eén aanroep van `generateContent`, met de foutgevallen die we allemaal
 * hetzelfde willen behandelen: geen sleutel, netwerkfout, een HTTP-fout, een
 * geblokkeerde prompt en een leeg antwoord.
 */
async function roepGeminiAan(
  body: Record<string, unknown>,
  options: { model?: string; signal?: AbortSignal },
): Promise<GeminiTekst> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return { ok: false, error: 'GEMINI_API_KEY is niet geconfigureerd.' }
  }

  const model = options.model ?? DEFAULT_MODEL
  const url = `${BASE_URL}/${model}:generateContent?key=${apiKey}`

  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      signal: options.signal,
      body: JSON.stringify(body),
    })
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Netwerkfout naar Gemini.',
    }
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    return {
      ok: false,
      error: `Gemini ${res.status}: ${text || res.statusText}`.slice(0, 400),
    }
  }

  type GeminiResp = {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> }
      finishReason?: string
    }>
    promptFeedback?: { blockReason?: string }
  }
  const json = (await res.json()) as GeminiResp

  if (json.promptFeedback?.blockReason) {
    return {
      ok: false,
      error: `Gemini blokkeerde de prompt (${json.promptFeedback.blockReason}).`,
    }
  }

  const text = json.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) {
    return { ok: false, error: 'Lege response van Gemini.' }
  }
  return { ok: true, text }
}

/**
 * Roep Gemini aan en forceer een JSON-response.
 * T is de verwachte shape van de JSON.
 */
export async function generateJson<T>(
  prompt: string,
  options: {
    model?: string
    temperature?: number
    signal?: AbortSignal
    schema?: GeminiSchema
  } = {},
): Promise<GeminiJsonResponse<T>> {
  const antwoord = await roepGeminiAan(
    {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: options.temperature ?? 0.4,
        responseMimeType: 'application/json',
        ...(options.schema ? { responseSchema: options.schema } : {}),
      },
    },
    options,
  )
  if (!antwoord.ok) return antwoord

  // Herstel losse LaTeX-backslashes vóór het parsen. Idempotent, dus een al
  // nette JSON (met `\\sin` enzovoort) blijft exact gelijk.
  const repaired = repairLatexBackslashes(antwoord.text)
  try {
    const data = JSON.parse(repaired) as T
    return { ok: true, data, raw: antwoord.text }
  } catch {
    return {
      ok: false,
      error: 'Gemini gaf geen geldige JSON terug.',
      raw: antwoord.text,
    }
  }
}

// =====================================================================
// Een lopend gesprek (AFG-1175)
// =====================================================================

/** Wie de beurt schreef. `bot` is wat de leerling eerder van ons terugkreeg. */
export type GespreksRol = 'leerling' | 'bot'

export type GespreksBeurt = {
  rol: GespreksRol
  tekst: string
}

export type GeminiGesprekResponse =
  | { ok: true; tekst: string }
  | { ok: false; error: string }

/**
 * Hoeveel beurten er hoogstens meegaan naar Gemini.
 *
 * Bij elke beurt moet de hele geschiedenis opnieuw mee, dus zonder afkappen
 * groeien de kosten kwadratisch: honderd berichten in één gesprek kosten zo
 * ongeveer €0,45 op één dag, afgekapt op acht ongeveer €0,13 (AFG-1160).
 * Een leerling merkt er niets van — acht beurten is ruim een hele hintladder.
 */
export const MAX_BEURTEN_MEE = 8

/**
 * De laatste `max` beurten, altijd beginnend bij de leerling.
 *
 * Gemini verwacht `user` en `model` om en om, te beginnen met `user`. Knip je
 * zomaar af, dan kan er een beurt van de bot vooraan komen te staan.
 */
export function laatsteBeurten(
  beurten: GespreksBeurt[],
  max: number = MAX_BEURTEN_MEE,
): GespreksBeurt[] {
  const staart = beurten.slice(Math.max(0, beurten.length - max))
  const eerste = staart.findIndex((b) => b.rol === 'leerling')
  return eerste === -1 ? [] : staart.slice(eerste)
}

/**
 * Een beurt in een lopend gesprek.
 *
 * Twee verschillen met `generateJson`, en allebei met opzet:
 *
 * 1. **`systemInstruction` is een apart veld**, geen eerste `user`-beurt. Wat
 *    de bot wel en niet mag, staat zo buiten de tekst van de leerling en is
 *    dus niet met een slimme vraag te overschrijven.
 * 2. **De beurten gaan om en om mee** (`user` / `model`), afgekapt op de
 *    laatste `MAX_BEURTEN_MEE`.
 *
 * Gewone tekst, geen JSON: wat hier uitkomt gaat eerst nog langs de controles
 * in `gesprek-controle.ts` voordat een leerling het te zien krijgt.
 */
export async function generateChat(
  input: { systemInstruction: string; beurten: GespreksBeurt[] },
  options: {
    model?: string
    temperature?: number
    signal?: AbortSignal
    maxBeurten?: number
    maxTokens?: number
  } = {},
): Promise<GeminiGesprekResponse> {
  const beurten = laatsteBeurten(input.beurten, options.maxBeurten)
  if (beurten.length === 0 || beurten[beurten.length - 1].rol !== 'leerling') {
    return { ok: false, error: 'Een gesprek eindigt met een beurt van de leerling.' }
  }

  const antwoord = await roepGeminiAan(
    {
      systemInstruction: { parts: [{ text: input.systemInstruction }] },
      contents: beurten.map((b) => ({
        role: b.rol === 'leerling' ? 'user' : 'model',
        parts: [{ text: b.tekst }],
      })),
      generationConfig: {
        temperature: options.temperature ?? 0.3,
        maxOutputTokens: options.maxTokens ?? 500,
      },
    },
    options,
  )
  if (!antwoord.ok) return antwoord

  const tekst = antwoord.text.trim()
  if (!tekst) return { ok: false, error: 'Lege response van Gemini.' }
  return { ok: true, tekst }
}
