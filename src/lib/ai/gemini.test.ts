import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  DEFAULT_MODEL,
  generateChat,
  generateJson,
  laatsteBeurten,
  repairLatexBackslashes,
} from './gemini'

/** Minimale geldige Gemini-response, met `text` overschrijfbaar per test. */
function geminiResponse(text: string) {
  return {
    candidates: [{ content: { parts: [{ text }] } }],
  }
}

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: 'status',
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as Response
}

describe('repairLatexBackslashes', () => {
  it('verdubbelt een losse LaTeX-backslash zodat JSON.parse slaagt', () => {
    const kapot =
      '{"error_explanation": "bij het differentieren van $\\sin(4x)$ moet je ..."}'
    const hersteld = repairLatexBackslashes(kapot)
    expect(() => JSON.parse(hersteld)).not.toThrow()
    expect(JSON.parse(hersteld).error_explanation).toContain('\\sin(4x)')
  })

  it('verdubbelt \\frac ook al is \\f een geldige JSON-escape (formfeed)', () => {
    const kapot =
      '{"error_explanation": "gebruik $\\frac{1}{2}$ en $\\cos(x)$"}'
    const hersteld = repairLatexBackslashes(kapot)
    expect(() => JSON.parse(hersteld)).not.toThrow()
    const waarde = JSON.parse(hersteld).error_explanation
    // Niet stilletjes een formfeed geworden: er staat echt \frac.
    expect(waarde).toContain('\\frac{1}{2}')
    expect(waarde).toContain('\\cos(x)')
    expect(waarde).not.toContain('\f')
  })

  it('laat een al nette JSON ongewijzigd', () => {
    const netjes =
      '{"error_explanation": "$\\\\sin(4x)$ en $\\\\frac{1}{2}$"}'
    expect(repairLatexBackslashes(netjes)).toBe(netjes)
  })

  it('herstelt een mix van goede en foute backslashes in één response', () => {
    // Precies het geval uit de bug: $\\sin$ (goed) naast $\sin(4x)$ (fout).
    const kapot =
      '{"error_explanation": "zoals $\\\\sin$ naast $\\sin(4x)$ en $\\cos(x)$"}'
    const hersteld = repairLatexBackslashes(kapot)
    expect(() => JSON.parse(hersteld)).not.toThrow()
    const waarde = JSON.parse(hersteld).error_explanation
    expect(waarde).toBe('zoals $\\sin$ naast $\\sin(4x)$ en $\\cos(x)$')
  })

  it('verdubbelt \\l en \\c, die geen geldige JSON-escape zijn', () => {
    const kapot = '{"s": "$\\ln(x)$ en $\\cdot$"}'
    const hersteld = repairLatexBackslashes(kapot)
    expect(() => JSON.parse(hersteld)).not.toThrow()
    expect(JSON.parse(hersteld).s).toBe('$\\ln(x)$ en $\\cdot$')
  })

  it('laat echte JSON-escapes zoals \\" \\\\ \\/ en \\uXXXX staan', () => {
    const metEscapes = '{"tekst": "een \\"citaat\\", een \\\\ en \\u00e9"}'
    expect(repairLatexBackslashes(metEscapes)).toBe(metEscapes)
    expect(JSON.parse(metEscapes).tekst).toBe('een "citaat", een \\ en é')
  })

  it('is idempotent', () => {
    const kapot = '{"x": "$\\sqrt{x}$"}'
    const eenKeer = repairLatexBackslashes(kapot)
    expect(repairLatexBackslashes(eenKeer)).toBe(eenKeer)
  })
})

describe('generateJson', () => {
  const oudeKey = process.env.GEMINI_API_KEY

  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'test-key'
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    process.env.GEMINI_API_KEY = oudeKey
    vi.unstubAllGlobals()
  })

  it('geeft een foutmelding als GEMINI_API_KEY ontbreekt, zonder fetch aan te roepen', async () => {
    delete process.env.GEMINI_API_KEY
    const result = await generateJson('vraag')
    expect(result).toEqual({
      ok: false,
      error: 'GEMINI_API_KEY is niet geconfigureerd.',
    })
    expect(fetch).not.toHaveBeenCalled()
  })

  // AFG-1162: `gemini-2.5-flash` is afgeschaft en gaf vanaf 1 november 2026
  // niets meer terug. Welk model we aanvragen, hoort dus vast te liggen en
  // niet op een omleiding van Google te steunen.
  it('vraagt het vastgelegde model aan, niet een afgeschaft model', async () => {
    expect(DEFAULT_MODEL).toBe('gemini-3.5-flash-lite')

    vi.mocked(fetch).mockResolvedValue(jsonResponse(geminiResponse('{"a": 1}')))
    await generateJson('vraag')

    const url = String(vi.mocked(fetch).mock.calls[0][0])
    expect(url).toContain(`/models/${DEFAULT_MODEL}:generateContent`)
  })

  it('geeft een foutmelding als fetch een netwerkfout gooit', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('kapotte verbinding'))
    const result = await generateJson('vraag')
    expect(result).toEqual({ ok: false, error: 'kapotte verbinding' })
  })

  it('geeft een foutmelding bij een niet-ok HTTP-status', async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ message: 'quota op' }, 429),
    )
    const result = await generateJson('vraag')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toContain('Gemini 429')
    }
  })

  it('geeft een foutmelding als de prompt geblokkeerd is', async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ promptFeedback: { blockReason: 'SAFETY' } }),
    )
    const result = await generateJson('vraag')
    expect(result).toEqual({
      ok: false,
      error: 'Gemini blokkeerde de prompt (SAFETY).',
    })
  })

  it('geeft een foutmelding bij een lege response', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ candidates: [] }))
    const result = await generateJson('vraag')
    expect(result).toEqual({ ok: false, error: 'Lege response van Gemini.' })
  })

  it('geeft een foutmelding als de tekst geen geldige JSON is, ook na het herstellen van LaTeX', async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse(geminiResponse('dit is geen json {')),
    )
    const result = await generateJson('vraag')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toBe('Gemini gaf geen geldige JSON terug.')
      expect(result.raw).toBe('dit is geen json {')
    }
  })

  it('geeft de geparste data terug bij een geldige JSON-response', async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse(geminiResponse('{"correct": true}')),
    )
    const result = await generateJson<{ correct: boolean }>('vraag')
    expect(result).toEqual({
      ok: true,
      data: { correct: true },
      raw: '{"correct": true}',
    })
  })
})

// =====================================================================
// Een lopend gesprek (AFG-1175)
// =====================================================================
describe('laatsteBeurten', () => {
  const b = (rol: 'leerling' | 'bot', tekst: string) => ({ rol, tekst })

  it('laat een kort gesprek ongemoeid', () => {
    const beurten = [b('leerling', 'een'), b('bot', 'twee'), b('leerling', 'drie')]
    expect(laatsteBeurten(beurten)).toEqual(beurten)
  })

  it('kapt af op de laatste beurten', () => {
    const beurten = Array.from({ length: 20 }, (_, i) =>
      b(i % 2 === 0 ? 'leerling' : 'bot', String(i)),
    )
    expect(laatsteBeurten(beurten, 4)).toHaveLength(4)
    expect(laatsteBeurten(beurten, 4)[3].tekst).toBe('19')
  })

  // Gemini verwacht user en model om en om, te beginnen met user. Knip je
  // zomaar af, dan kan er een beurt van de bot vooraan komen te staan.
  it('begint altijd bij de leerling, ook na afkappen', () => {
    const beurten = [
      b('leerling', 'een'),
      b('bot', 'twee'),
      b('leerling', 'drie'),
      b('bot', 'vier'),
      b('leerling', 'vijf'),
    ]
    const afgekapt = laatsteBeurten(beurten, 4)
    expect(afgekapt[0].rol).toBe('leerling')
    expect(afgekapt.map((x) => x.tekst)).toEqual(['drie', 'vier', 'vijf'])
  })

  it('geeft niets terug als er geen beurt van de leerling bij zit', () => {
    expect(laatsteBeurten([b('bot', 'alleen ik')])).toEqual([])
  })
})

describe('generateChat', () => {
  const oudeKey = process.env.GEMINI_API_KEY

  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'test-key'
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    process.env.GEMINI_API_KEY = oudeKey
    vi.unstubAllGlobals()
  })

  function verstuurdeBody() {
    return JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body))
  }

  it('zet de instructie in systemInstruction, niet in een beurt van de leerling', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse(geminiResponse('Wat staat er onder de streep?')))
    await generateChat({
      systemInstruction: 'Je bent een wiskundedocent.',
      beurten: [{ rol: 'leerling', tekst: 'ik snap het niet' }],
    })

    const body = verstuurdeBody()
    expect(body.systemInstruction.parts[0].text).toBe('Je bent een wiskundedocent.')
    expect(JSON.stringify(body.contents)).not.toContain('wiskundedocent')
  })

  it('stuurt de beurten als user en model om en om mee', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse(geminiResponse('ok')))
    await generateChat({
      systemInstruction: 'instructie',
      beurten: [
        { rol: 'leerling', tekst: 'een' },
        { rol: 'bot', tekst: 'twee' },
        { rol: 'leerling', tekst: 'drie' },
      ],
    })

    expect(verstuurdeBody().contents).toEqual([
      { role: 'user', parts: [{ text: 'een' }] },
      { role: 'model', parts: [{ text: 'twee' }] },
      { role: 'user', parts: [{ text: 'drie' }] },
    ])
  })

  it('vraagt geen JSON aan: een gesprek is gewone tekst', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse(geminiResponse('ok')))
    await generateChat({
      systemInstruction: 'instructie',
      beurten: [{ rol: 'leerling', tekst: 'een' }],
    })
    expect(verstuurdeBody().generationConfig.responseMimeType).toBeUndefined()
  })

  it('belt niet als het gesprek niet eindigt met een vraag van de leerling', async () => {
    const result = await generateChat({
      systemInstruction: 'instructie',
      beurten: [
        { rol: 'leerling', tekst: 'een' },
        { rol: 'bot', tekst: 'twee' },
      ],
    })
    expect(result.ok).toBe(false)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('geeft de tekst terug, zonder witruimte eromheen', async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse(geminiResponse('  Wat staat er boven de streep?\n')),
    )
    const result = await generateChat({
      systemInstruction: 'instructie',
      beurten: [{ rol: 'leerling', tekst: 'een' }],
    })
    expect(result).toEqual({ ok: true, tekst: 'Wat staat er boven de streep?' })
  })

  it('geeft een foutmelding door in plaats van hem op te eten', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ message: 'quota op' }, 429))
    const result = await generateChat({
      systemInstruction: 'instructie',
      beurten: [{ rol: 'leerling', tekst: 'een' }],
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('Gemini 429')
  })
})
