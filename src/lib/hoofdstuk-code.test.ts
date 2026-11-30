import { describe, expect, it } from 'vitest'

import { hoofdstukCode, stripChapterCode } from './hoofdstuk-code'

describe('hoofdstukCode', () => {
  it('houdt een boeknummer als H plus het getal', () => {
    expect(hoofdstukCode('h2')).toBe('H2')
    expect(hoofdstukCode('h16')).toBe('H16')
    expect(hoofdstukCode('H10')).toBe('H10')
  })

  it('geeft Beweging de letter B, hoogstens drie tekens', () => {
    expect(hoofdstukCode('beweging')).toBe('B')
    expect(hoofdstukCode('beweging').length).toBeLessThanOrEqual(3)
  })

  it('kapt een onbekende slug af zodat het vakje niet overloopt', () => {
    expect(hoofdstukCode('iets-anders')).toBe('IET')
  })
})

describe('stripChapterCode', () => {
  it('haalt het hoofdstuknummer met een em-dash van de titel', () => {
    expect(stripChapterCode('H2 — De afgeleide functie')).toBe('De afgeleide functie')
  })

  it('werkt ook met een en-dash of een gewoon streepje', () => {
    expect(stripChapterCode('H3 – Kettingregel')).toBe('Kettingregel')
    expect(stripChapterCode('H10 - Extreme waarden')).toBe('Extreme waarden')
  })

  it('laat een titel zonder hoofdstukcode ongemoeid', () => {
    expect(stripChapterCode('Beweging')).toBe('Beweging')
  })
})
