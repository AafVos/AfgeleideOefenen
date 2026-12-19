import { describe, expect, it } from 'vitest'

import {
  controleerBeweerdeAfgeleide,
  controleerNumeriekeEquivalentie,
} from './numerieke-controle'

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

// =====================================================================
// AFG-1031: een leerling typt een gemengd getal als "7(1)/(2)" (bedoeld:
// 7½), maar direct achter een cijfer betekent "(a)/(b)" hier een
// vermenigvuldiging: 7(1)/(2) is 7 keer een half, dus 3,5 — niet 7,5. Dat is
// dezelfde reden waarom migratie 0066 deze schrijfwijzen als foute
// alternatieven heeft weggehaald. Dit vangnet (AFG-1029) moet ze dus ook
// als 'ongelijk' zien, ook al zegt de AI soms "correct".
// =====================================================================

describe('controleerNumeriekeEquivalentie — gemengd getal als 7(1)/(2) (AFG-1031)', () => {
  it('1(1)/(2)sqrt(x) is niet hetzelfde als 1,5*sqrt(x)', () => {
    expect(controleerNumeriekeEquivalentie('1(1)/(2)sqrt(x)', '1,5*sqrt(x)')).toBe('ongelijk')
  })

  it('2(1)/(2)xsqrt(x) is niet hetzelfde als 2,5*x*sqrt(x)', () => {
    expect(controleerNumeriekeEquivalentie('2(1)/(2)xsqrt(x)', '2,5*x*sqrt(x)')).toBe('ongelijk')
  })

  it('3(1)/(2)x^(2)sqrt(x) is niet hetzelfde als 3,5*x^2*sqrt(x)', () => {
    expect(controleerNumeriekeEquivalentie('3(1)/(2)x^(2)sqrt(x)', '3,5*x^2*sqrt(x)')).toBe(
      'ongelijk',
    )
  })

  it('3(1)/(2)x^(2)sqrt(x)-6x is niet hetzelfde als 3,5*x^2*sqrt(x) - 6x', () => {
    expect(
      controleerNumeriekeEquivalentie('3(1)/(2)x^(2)sqrt(x)-6x', '3,5*x^2*sqrt(x) - 6x'),
    ).toBe('ongelijk')
  })

  it('7(1)/(2)x^(2)-16x is niet hetzelfde als 7,5x^2 - 16x', () => {
    expect(controleerNumeriekeEquivalentie('7(1)/(2)x^(2)-16x', '7,5x^2 - 16x')).toBe('ongelijk')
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

// =====================================================================
// AFG-1044: de n-de machtswortel (\sqrt[n]{...}) en \log komen wel voor in
// echte opgaven (o.a. afgeleiden van derdemachtswortels), maar werden niet
// getest. Een oneven machtswortel van een negatief grondtal bestaat gewoon
// (de derdemachtswortel van -8 is -2) en moet dus ook op een negatief
// steekproefpunt vergeleken worden, niet stilzwijgend worden overgeslagen.
// =====================================================================

describe('controleerNumeriekeEquivalentie — n-de machtswortel \\sqrt[n]{...} (AFG-1044)', () => {
  it('herkent dezelfde derdemachtswortel, anders geschreven', () => {
    expect(controleerNumeriekeEquivalentie('\\sqrt[3]{x}', '\\sqrt[3]{x}')).toBe('gelijk')
    expect(controleerNumeriekeEquivalentie('\\sqrt[3]{8x}', '2*\\sqrt[3]{x}')).toBe('gelijk')
  })

  it('rekent een derdemachtswortel van een negatief grondtal goed (-8 -> -2)', () => {
    expect(controleerNumeriekeEquivalentie('\\sqrt[3]{-8}', '-2')).toBe('gelijk')
  })

  it('ziet het verschil tussen een derde- en een vierdemachtswortel, ook bij een negatief grondtal', () => {
    expect(controleerNumeriekeEquivalentie('\\sqrt[3]{x}', '\\sqrt[4]{x}')).toBe('ongelijk')
  })

  it('een verkeerde factor onder een derdemachtswortel is echt fout', () => {
    expect(controleerNumeriekeEquivalentie('\\sqrt[3]{x}', '\\sqrt[3]{2x}')).toBe('ongelijk')
  })

  it('geeft "onbekend" voor een vierdemachtswortel (even index) van een negatief grondtal, in plaats van af te keuren', () => {
    expect(controleerNumeriekeEquivalentie('\\sqrt[4]{-8}', '\\sqrt[4]{-8}')).toBe('onbekend')
  })
})

describe('controleerNumeriekeEquivalentie — \\log (AFG-1044)', () => {
  it('herkent dezelfde uitdrukking met \\log, anders geschreven', () => {
    expect(controleerNumeriekeEquivalentie('\\log(100x)', '2+\\log(x)')).toBe('gelijk')
  })

  it('ziet het verschil tussen \\log en \\ln', () => {
    expect(controleerNumeriekeEquivalentie('\\log(x)', '\\ln(x)')).toBe('ongelijk')
  })

  it('geeft "onbekend" voor \\log van een negatief getal, in plaats van af te keuren', () => {
    expect(controleerNumeriekeEquivalentie('\\log(-x)', '\\log(-x)')).toBe('onbekend')
  })
})

// =====================================================================
// Een beweerde afgeleide narekenen (AFG-1175)
// =====================================================================
describe('controleerBeweerdeAfgeleide', () => {
  it('rekent een goede afgeleide na als gelijk', () => {
    expect(controleerBeweerdeAfgeleide('x^3', '3x^2')).toBe('gelijk')
    expect(controleerBeweerdeAfgeleide('(4x+3)/(x-1)', '-7/((x-1)^2)')).toBe('gelijk')
    expect(controleerBeweerdeAfgeleide('4^x', '4^x*ln(4)')).toBe('gelijk')
  })

  it('herkent LaTeX-notatie, zoals de bot hem opschrijft', () => {
    expect(controleerBeweerdeAfgeleide('ln(x)/ln(5)', '\\dfrac{1}{x \\ln(5)}')).toBe('gelijk')
    expect(
      controleerBeweerdeAfgeleide(
        '(x^3-2x)*(4x+1)',
        '(3x^{2} - 2)(4x + 1) + (x^{3} - 2x) \\cdot 4',
      ),
    ).toBe('gelijk')
  })

  it('wijst een afgeleide af die er plausibel uitziet maar niet klopt', () => {
    // Kettingregel vergeten.
    expect(controleerBeweerdeAfgeleide('(2x+1)^3', '3(2x+1)^2')).toBe('ongelijk')
    // De noemer ook afgeleid, in plaats van in het kwadraat.
    expect(controleerBeweerdeAfgeleide('(4x+3)/(x-1)', '4/1')).toBe('ongelijk')
    // Plus in plaats van min bij de quotiëntregel.
    expect(controleerBeweerdeAfgeleide('(4x+3)/(x-1)', '1/((x-1)^2)')).toBe('ongelijk')
  })

  it('wijst een andere variabele af', () => {
    expect(controleerBeweerdeAfgeleide('x^3', '3t^2')).toBe('ongelijk')
  })

  it('volgt de variabele van de som, ook als dat geen x is', () => {
    expect(controleerBeweerdeAfgeleide('t^3', '3t^2')).toBe('gelijk')
  })

  it('zegt onbekend als er niets na te rekenen valt', () => {
    expect(controleerBeweerdeAfgeleide('dit is geen som', '3x^2')).toBe('onbekend')
    expect(controleerBeweerdeAfgeleide('x^3', '))(')).toBe('onbekend')
    // Zonder variabele is er geen steekproef te trekken.
    expect(controleerBeweerdeAfgeleide('7', '0')).toBe('onbekend')
  })
})
