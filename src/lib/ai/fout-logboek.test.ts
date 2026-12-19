import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { korteMelding, noteerAiControleFout } from './fout-logboek'

describe('korteMelding', () => {
  it('maakt er één regel van', () => {
    expect(korteMelding('Gemini 429:\n  quota op')).toBe('Gemini 429: quota op')
  })

  it('haalt een sleutel uit de melding', () => {
    const ruw =
      'request to https://generativelanguage.googleapis.com/v1beta/models/x:generateContent?key=AIzaGEHEIM failed'
    expect(korteMelding(ruw)).toContain('key=<weggelaten>')
    expect(korteMelding(ruw)).not.toContain('AIzaGEHEIM')
  })

  it('knipt een hele lange melding af op 300 tekens', () => {
    expect(korteMelding('x'.repeat(5000))).toHaveLength(300)
  })

  it('geeft iets leesbaars bij een lege of rare fout', () => {
    expect(korteMelding('   ')).toBe('geen melding')
    expect(korteMelding(new Error('kapot'))).toBe('kapot')
  })
})

describe('noteerAiControleFout', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('doet niets zonder database', async () => {
    await expect(noteerAiControleFout(null, 'antwoord-controle', 'kapot')).resolves.toBeUndefined()
  })

  it('laat een leerling nooit merken dat het noteren zelf misgaat', async () => {
    const db = {
      rpc: async () => {
        throw new Error('database onbereikbaar')
      },
    } as unknown as Parameters<typeof noteerAiControleFout>[0]

    await expect(noteerAiControleFout(db, 'antwoord-controle', 'kapot')).resolves.toBeUndefined()
    expect(vi.mocked(console.error)).toHaveBeenCalled()
  })
})
