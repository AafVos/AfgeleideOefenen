import { describe, expect, it } from 'vitest'

import { deelLink } from './deel-link'
import { proberenVanOefenen } from './practice/proberen'

describe('deelLink', () => {
  it('zet van=klas op een kale pagina', () => {
    expect(deelLink('/nl/theorie/machtsregel')).toBe('/nl/theorie/machtsregel?van=klas')
  })

  it('laat het hoofdstuk staan', () => {
    expect(deelLink('/nl/oefenen?chapter=h2')).toBe('/nl/oefenen?chapter=h2&van=klas')
  })

  it('zet van=klas op de proef, met de soort som erbij', () => {
    expect(deelLink('/nl/proberen?chapter=h2&topic=macht')).toBe(
      '/nl/proberen?chapter=h2&topic=macht&van=klas',
    )
  })

  it('bouwt een proberen-link met van=klas uit een oefenlink, voor delen na oefenen (AFG-944)', () => {
    const oefenlink = '/oefenen?chapter=h2&topic=h2_machten&cluster=wortelvorm'
    expect(deelLink(proberenVanOefenen(oefenlink))).toBe(
      '/proberen?chapter=h2&topic=h2_machten&cluster=wortelvorm&van=klas',
    )
  })
})
