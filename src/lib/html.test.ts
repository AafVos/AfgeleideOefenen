import { describe, expect, it } from 'vitest'

import { escapeHtml } from './html'

describe('escapeHtml', () => {
  it('escaped kleiner-dan, groter-dan en ampersand', () => {
    expect(escapeHtml('<script>a && b</script>')).toBe(
      '&lt;script&gt;a &amp;&amp; b&lt;/script&gt;',
    )
  })

  it('escaped ook het aanhalingsteken', () => {
    expect(escapeHtml('Jan "de Beste" Jansen')).toBe('Jan &quot;de Beste&quot; Jansen')
  })

  it('laat gewone tekst ongemoeid', () => {
    expect(escapeHtml('gewone tekst zonder bijzondere tekens')).toBe(
      'gewone tekst zonder bijzondere tekens',
    )
  })
})
