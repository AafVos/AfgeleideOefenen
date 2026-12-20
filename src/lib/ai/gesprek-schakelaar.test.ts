import { describe, expect, it } from 'vitest'

import {
  gesprekMagBijSoort,
  gesprekMagVoorAccount,
  gesprekStand,
} from './gesprek-schakelaar'

describe('de schakelaar', () => {
  // Zoals `oefenIndeling()`: de feature kan in stukken naar main, maar een
  // leerling ziet er niets van tot Aaf ja zegt (regelboek 2a, stap 6). Aaf
  // probeert hem eerst zelf met de echte Gemini (AFG-1183).
  it('staat op beheerder', () => {
    expect(gesprekStand()).toBe('beheerder')
  })

  it('laat een leerling nergens een gesprek toe', () => {
    expect(gesprekMagBijSoort('eenvoudige_breuk')).toBe(false)
    expect(gesprekMagBijSoort('twee_polynomen')).toBe(false)
    expect(gesprekMagBijSoort('basis_gx_glog')).toBe(false)
    expect(gesprekMagBijSoort('ketting_lineair')).toBe(false)
    expect(gesprekMagBijSoort(null)).toBe(false)
  })

  it('laat een beheerder wél een gesprek toe bij een uitgeschreven onderwerp', () => {
    expect(gesprekMagBijSoort('eenvoudige_breuk', true)).toBe(true)
    expect(gesprekMagBijSoort('twee_polynomen', true)).toBe(true)
    expect(gesprekMagBijSoort('basis_gx_glog', true)).toBe(true)
  })

  it('houdt ook voor een beheerder de soorten zonder inhoud dicht', () => {
    expect(gesprekMagBijSoort('ketting_lineair', true)).toBe(false)
    expect(gesprekMagBijSoort(null, true)).toBe(false)
    expect(gesprekMagBijSoort(undefined, true)).toBe(false)
  })

  it('kijkt los van de soort som naar het account', () => {
    expect(gesprekMagVoorAccount(true)).toBe(true)
    expect(gesprekMagVoorAccount(false)).toBe(false)
  })
})
