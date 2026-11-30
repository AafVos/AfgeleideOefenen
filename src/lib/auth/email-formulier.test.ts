import { describe, expect, it } from 'vitest'

import { toonEmailFormulierMeteen } from './email-formulier'

describe('toonEmailFormulierMeteen', () => {
  it('toont het formulier meteen als Google uitstaat', () => {
    expect(toonEmailFormulierMeteen(false)).toBe(true)
  })

  it('klapt het formulier in als Google aanstaat', () => {
    expect(toonEmailFormulierMeteen(true)).toBe(false)
  })

  it('toont het formulier alsnog meteen bij een fout, ook met Google aan', () => {
    expect(toonEmailFormulierMeteen(true, true)).toBe(true)
  })
})
