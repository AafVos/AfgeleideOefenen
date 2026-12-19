import { afterEach, describe, expect, it, vi } from 'vitest'

import type { generateChat } from './gemini'
import { GESPREK_ONDERWERPEN } from './gesprek-onderwerpen'
import { tredeVoorBeurt, volgendeBeurt, type GespreksBeurt } from './gesprek'

afterEach(() => {
  vi.unstubAllEnvs()
})

const breuk = GESPREK_ONDERWERPEN.find((o) => o.slug === 'eenvoudige_breuk')!

const vraag = {
  onderwerp: breuk,
  latexBody: 'f(x) = \\frac{x-2}{x+5}',
  antwoordVanLeerling: '1/(x+5)^2',
  juisteAntwoord: '7/(x+5)^2',
  alternatieven: [],
}

const leerling = (tekst: string): GespreksBeurt => ({ rol: 'leerling', tekst })
const bot = (tekst: string): GespreksBeurt => ({ rol: 'bot', tekst })

/** Een nep-Gemini die altijd hetzelfde zegt, en bijhoudt of hij gebeld is. */
function nepModel(antwoord: string) {
  return vi.fn(async () => ({ ok: true as const, tekst: antwoord })) as unknown as typeof generateChat
}

describe('tredeVoorBeurt', () => {
  it('begint bij de diagnosevraag', () => {
    expect(tredeVoorBeurt([])).toBe(0)
  })

  it('klimt één trede per beurt van de bot', () => {
    expect(tredeVoorBeurt([bot('a'), leerling('b')])).toBe(1)
    expect(tredeVoorBeurt([bot('a'), leerling('b'), bot('c'), leerling('d')])).toBe(2)
  })

  it('blijft op de laatste trede hangen en loopt er niet voorbij', () => {
    const lang = Array.from({ length: 30 }, (_, i) =>
      i % 2 === 0 ? bot(String(i)) : leerling(String(i)),
    )
    expect(tredeVoorBeurt(lang)).toBe(4)
  })
})

describe('volgendeBeurt', () => {
  it('opent met de diagnosevraag, zonder Gemini te bellen', async () => {
    const roep = nepModel('iets anders')
    const uitslag = await volgendeBeurt({ ...vraag, beurten: [] }, { roep })

    expect(uitslag.trede).toBe(0)
    expect(uitslag.tekst).toBe(breuk.diagnose)
    expect(roep).not.toHaveBeenCalled()
  })

  it('doet de voorbeeldsom zelf voor, zonder Gemini te bellen', async () => {
    const roep = nepModel('iets anders')
    const beurten = [bot('0'), leerling('a'), bot('1'), leerling('b'), bot('2'), leerling('c')]
    const uitslag = await volgendeBeurt({ ...vraag, beurten }, { roep })

    expect(uitslag.trede).toBe(3)
    expect(uitslag.tekst).toContain('Stap 3.')
    expect(roep).not.toHaveBeenCalled()
  })

  it('laat Gemini de tussenliggende tredes in eigen woorden zeggen', async () => {
    const roep = nepModel('Wat staat er boven de streep, en wat eronder?')
    const uitslag = await volgendeBeurt(
      { ...vraag, beurten: [bot('0'), leerling('ik snap b niet')] },
      { roep },
    )

    expect(uitslag.trede).toBe(1)
    expect(uitslag.tekst).toBe('Wat staat er boven de streep, en wat eronder?')
    expect(uitslag.terugvalReden).toBeNull()
    expect(roep).toHaveBeenCalledOnce()
  })

  it('geeft Gemini alleen de trede waar de leerling aan toe is', async () => {
    const roep = nepModel('ok')
    await volgendeBeurt({ ...vraag, beurten: [bot('0'), leerling('a')] }, { roep })

    const instructie = vi.mocked(roep).mock.calls[0][0].systemInstruction
    expect(instructie).toContain('trede 1')
    // De voorbeeldsom hoort hij pas op trede 3 te zien.
    expect(instructie).not.toContain('Stap 3.')
  })

  it('valt terug op de vaste tekst als Gemini niets teruggeeft', async () => {
    const roep = vi.fn(async () => ({
      ok: false as const,
      error: 'Gemini 429: quota op',
    })) as unknown as typeof generateChat

    const uitslag = await volgendeBeurt({ ...vraag, beurten: [bot('0'), leerling('a')] }, { roep })
    expect(uitslag.tekst).toBe(breuk.trede1)
    expect(uitslag.terugvalReden).toContain('429')
  })

  it('valt terug op de vaste tekst als het antwoord zou lekken', async () => {
    const roep = nepModel('Je komt uit op $\\frac{7}{(x+5)^2}$.')
    const uitslag = await volgendeBeurt({ ...vraag, beurten: [bot('0'), leerling('a')] }, { roep })

    expect(uitslag.tekst).toBe(breuk.trede1)
    expect(uitslag.terugvalReden).toBe('antwoordlek')
  })

  it('valt terug als de bot de som van de leerling zelf gaat uitrekenen', async () => {
    const roep = nepModel("Je teller is $x-2$, dus $g'(x) = 1$.")
    const uitslag = await volgendeBeurt({ ...vraag, beurten: [bot('0'), leerling('a')] }, { roep })

    expect(uitslag.tekst).toBe(breuk.trede1)
    expect(uitslag.terugvalReden).toBe('rekent-zelf')
  })

  it('belt Gemini niet in de neppe modus, maar geeft wel de juiste trede', async () => {
    vi.stubEnv('AI_CHECK_MODE', 'stub')
    vi.stubEnv('NODE_ENV', 'test')
    const roep = nepModel('zou Gemini zeggen')

    const uitslag = await volgendeBeurt({ ...vraag, beurten: [bot('0'), leerling('a')] }, { roep })
    expect(roep).not.toHaveBeenCalled()
    expect(uitslag.tekst).toBe(breuk.trede1)
  })
})
