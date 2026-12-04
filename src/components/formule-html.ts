import katex from 'katex'

/**
 * Zichtbare KaTeX-HTML plus een MathML-versie.
 *
 * `output: 'html'` zet `aria-hidden` op de enige versie, dus een schermlezer
 * slaat de formule over. MathML blijft visueel weg via de KaTeX-CSS; de
 * schermlezer leest die wel.
 *
 * `throwOnError: true` + eigen catch in plaats van KaTeX' eigen
 * `throwOnError: false`: anders zet KaTeX bij ongeldige LaTeX (bijvoorbeeld
 * een leerling die halverwege een breuk typt) zijn eigen foutspan neer, met
 * een Engelse technische melding in de `title` (AFG-1074). Die vangen we af
 * en tonen in plaats daarvan dezelfde "…" als bij een leeg antwoord.
 */
export function formuleHtml(
  tex: string,
  weergave: { displayMode?: boolean; wrap?: boolean } = {},
): string {
  const displayMode = weergave.displayMode ?? false
  const wrap = weergave.wrap ?? false
  const blok = displayMode && !wrap
  try {
    return katex.renderToString(wrap ? `\\displaystyle ${tex}` : tex, {
      displayMode: blok,
      throwOnError: true,
      strict: 'ignore',
      output: 'htmlAndMathml',
    })
  } catch (err) {
    if (err instanceof katex.ParseError) {
      return katex.renderToString('\\ldots', {
        displayMode: blok,
        throwOnError: false,
        strict: 'ignore',
        output: 'htmlAndMathml',
      })
    }
    throw err
  }
}
