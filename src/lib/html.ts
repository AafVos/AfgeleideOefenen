/** Escaped tekst voor gebruik in HTML, inclusief aanhalingstekens (voor attributen). */
export function escapeHtml(waarde: string): string {
  return waarde
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
