import { describe, expect, it } from 'vitest'

import { gesprekMagBijSoort, gesprekStand } from './gesprek-schakelaar'

describe('de schakelaar', () => {
  // AFG-1182: Aaf wil eerst zelf met de echte Gemini testen, dus staat de
  // stand op 'beheerder' in plaats van 'uit' of 'aan'.
  it('staat op beheerder', () => {
    expect(gesprekStand()).toBe('beheerder')
  })

  it('laat een leerling (geen admin) nergens een gesprek toe', () => {
    expect(gesprekMagBijSoort('eenvoudige_breuk', null)).toBe(false)
    expect(gesprekMagBijSoort('twee_polynomen', 'leerling')).toBe(false)
    expect(gesprekMagBijSoort('ketting_lineair', undefined)).toBe(false)
    expect(gesprekMagBijSoort(null, 'admin')).toBe(false)
  })

  it('laat een admin toe bij een uitgeschreven onderwerp', () => {
    expect(gesprekMagBijSoort('eenvoudige_breuk', 'admin')).toBe(true)
  })

  it('laat ook een admin niet toe buiten de uitgeschreven onderwerpen', () => {
    expect(gesprekMagBijSoort('iets-onbekends', 'admin')).toBe(false)
  })
})
