import { describe, expect, it } from 'vitest'

import { controleerNumeriekeEquivalentie } from './numerieke-controle'

// =====================================================================
// AFG-1029: Gemini rekende drie aantoonbaar foute antwoorden toch goed.
// Deze module is het vangnet: ongeacht wat de AI zegt, mag dit nooit
// 'gelijk' worden.
// =====================================================================

describe('controleerNumeriekeEquivalentie — de drie gevonden fouten', () => {
  it('54^(5)-18x^(2) is niet hetzelfde als 54x^5-18x^2', () => {
    expect(
      controleerNumeriekeEquivalentie('54^(5)-18x^(2)', '2 \\cdot 9x^2(3x^3 - 1)'),
    ).toBe('ongelijk')
    expect(controleerNumeriekeEquivalentie('54^(5)-18x^(2)', '54x^5-18x^2')).toBe('ongelijk')
  })

  it('2xlinx+x is niet hetzelfde als 2x ln(x) + x', () => {
    expect(controleerNumeriekeEquivalentie('2xlinx+x', '2x ln(x) + x')).toBe('ongelijk')
  })

  it('(x+5)-(x-2)/(x+5)² is niet hetzelfde als 7/(x+5)^2', () => {
    expect(controleerNumeriekeEquivalentie('(x+5)-(x-2)/(x+5)²', '7/(x + 5)^2')).toBe('ongelijk')
  })
})

describe('controleerNumeriekeEquivalentie — blijft "gelijk" of "onbekend" voor echt goede antwoorden', () => {
  it('herkent dezelfde veelterm, anders geschreven', () => {
    expect(controleerNumeriekeEquivalentie('54x^5-18x^2', '2 \\cdot 9x^2(3x^3 - 1)')).toBe('gelijk')
    expect(controleerNumeriekeEquivalentie('3*(2x+1)^2*2', '6(2x+1)^2')).toBe('gelijk')
    expect(controleerNumeriekeEquivalentie('2*(3x+2)*3', '6(3x+2)')).toBe('gelijk')
    expect(controleerNumeriekeEquivalentie('4*x^3', '4x^3')).toBe('gelijk')
  })

  it('herkent een breuk met negatieve macht', () => {
    expect(controleerNumeriekeEquivalentie('-1/x^2', '-x^-2')).toBe('gelijk')
  })

  it('herkent een vergeten haakje bij een functienaam', () => {
    expect(controleerNumeriekeEquivalentie('2sinx', '2sin(x)')).toBe('gelijk')
  })

  it('een vergeten exponent is echt fout', () => {
    expect(controleerNumeriekeEquivalentie('3*(2x+1)*2', '6(2x+1)^2')).toBe('ongelijk')
  })

  it('een verkeerde constante factor is echt fout', () => {
    expect(controleerNumeriekeEquivalentie('7x^2', '21x^2')).toBe('ongelijk')
  })

  it('geeft "onbekend" als het antwoord niet te parsen is, in plaats van het af te keuren', () => {
    expect(controleerNumeriekeEquivalentie('x = 2', '6x^2')).toBe('onbekend')
  })

  it('geeft "onbekend" bij meer dan één variabele in het goede antwoord', () => {
    expect(controleerNumeriekeEquivalentie('q+t', 't+q')).toBe('onbekend')
  })
})
