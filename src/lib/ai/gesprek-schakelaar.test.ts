import { describe, expect, it } from 'vitest'

import { gesprekMagBijSoort, gesprekStand } from './gesprek-schakelaar'

describe('de schakelaar', () => {
  // Zoals `oefenIndeling()`: de feature kan in stukken naar main, maar een
  // leerling ziet er niets van tot Aaf ja zegt (regelboek 2a, stap 6).
  it('staat uit', () => {
    expect(gesprekStand()).toBe('uit')
  })

  it('laat met de schakelaar uit nergens een gesprek toe', () => {
    expect(gesprekMagBijSoort('eenvoudige_breuk')).toBe(false)
    expect(gesprekMagBijSoort('twee_polynomen')).toBe(false)
    expect(gesprekMagBijSoort('ketting_lineair')).toBe(false)
    expect(gesprekMagBijSoort(null)).toBe(false)
  })
})
