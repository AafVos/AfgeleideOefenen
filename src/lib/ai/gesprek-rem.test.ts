import { describe, expect, it, vi } from 'vitest'

import { BERICHTEN_PER_DAG, REM_BERICHT, telGesprekBericht } from './gesprek-rem'

/** Een nep-client die precies doet wat `.rpc(...).maybeSingle()` doet. */
function nepService(uitkomst: { data: unknown; error: { message: string } | null }) {
  const rpc = vi.fn(() => ({ maybeSingle: async () => uitkomst }))
  return { client: { rpc } as never, rpc }
}

describe('telGesprekBericht', () => {
  it('telt het bericht mee en geeft de stand terug', async () => {
    const { client, rpc } = nepService({ data: { mag: true, aantal: 7 }, error: null })
    expect(await telGesprekBericht(client, 'leerling-1')).toEqual({ mag: true, aantal: 7 })
    expect(rpc).toHaveBeenCalledWith('gesprek_bericht_tellen', {
      p_gebruiker: 'leerling-1',
      p_grens: BERICHTEN_PER_DAG,
    })
  })

  it('geeft mag=false door als de dagrem geraakt is', async () => {
    const { client } = nepService({ data: { mag: false, aantal: 50 }, error: null })
    expect(await telGesprekBericht(client, 'leerling-1')).toEqual({ mag: false, aantal: 50 })
  })

  // De rem is er tegen misbruik. Hem bij een hapering van de database
  // dichtgooien zou een leerling raken die niets verkeerd doet.
  it('laat het bericht door als de database hapert', async () => {
    const { client } = nepService({ data: null, error: { message: 'verbinding weg' } })
    expect(await telGesprekBericht(client, 'leerling-1')).toEqual({ mag: true, aantal: 0 })
  })
})

describe('het bericht bij de rem', () => {
  // Regelboek 1.4: de site blijft gratis en zonder limiet voor wie een
  // account heeft. De rem mag dus nooit als limiet klinken (AFG-1165).
  it('zegt dat het morgen weer kan, zonder limiet-taal', () => {
    expect(REM_BERICHT).toContain('Morgen kan het weer')
    expect(REM_BERICHT.toLowerCase()).not.toContain('limiet')
    expect(REM_BERICHT.toLowerCase()).not.toContain('maximum')
    expect(REM_BERICHT.toLowerCase()).not.toContain('fout')
  })

  it('staat zo hoog dat een normale leerling er nooit aan komt', () => {
    expect(BERICHTEN_PER_DAG).toBe(50)
  })
})
