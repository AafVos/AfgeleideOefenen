/**
 * De inhoud waar het gesprek op leunt (AFG-1163, AFG-1175).
 *
 * Alles hieronder is uitgeschreven en nagerekend door de Vakdidacticus; de
 * bot verzint hier niets bij. Dat is het hele idee van richting A: het model
 * voert het gesprek, maar de wiskunde die een leerling te zien krijgt staat
 * van tevoren vast.
 *
 * Per onderwerp (de slug van `topic_clusters_new`): de diagnosevraag voor
 * stap 0, de vier tredes van de hintladder, en één analoge voorbeeldsom —
 * nooit de som van de leerling zelf.
 *
 * De voorbeeldsommen staan er twee keer in: als tekst voor de leerling, en
 * als `functie`/`afgeleide` in typklare notatie. Dat tweede is geen doublure
 * maar de controle: `gesprek-onderwerpen.test.ts` rekent elke voorbeeldsom na
 * met `controleerBeweerdeAfgeleide`, en `gesprek-controle.ts` laat alleen
 * déze afgeleiden door naar de leerling.
 */

/** Eén analoge voorbeeldsom: trede 3 van de ladder. */
export type Voorbeeldsom = {
  /**
   * Bij welke vorm van de som van de leerling dit voorbeeld hoort. Alleen
   * `basis_gx_glog` heeft er twee; de rest heeft er één die altijd past.
   */
  past: (latexBody: string) => boolean
  /** De voorbeeldfunctie in typklare notatie, om zelf na te rekenen. */
  functie: string
  /** De afgeleide ervan, in dezelfde notatie. */
  afgeleide: string
  /**
   * De onderdelen die in het voorbeeld apart afgeleid worden ($g$ en $h$ bij
   * de product- en quotiëntregel). Ook die beweringen komen in de tekst te
   * staan, en ook die horen nagerekend te zijn in plaats van geloofd.
   */
  delen?: { functie: string; afgeleide: string }[]
  /** Wat de leerling te zien krijgt. */
  tekst: string
}

export type GesprekOnderwerp = {
  /** `topic_clusters_new.slug`. */
  slug: string
  naam: string
  /** Waar de theorie staat, voor trede 4. */
  theorie: string
  /** De gesloten vraag voor stap 0: waar loop je vast? */
  diagnose: string
  /** Trede 1 t/m 4. Trede 3 is de voorbeeldsom en zit in `voorbeelden`. */
  trede1: string
  trede2: string
  trede4: string
  voorbeelden: Voorbeeldsom[]
  /** Wat in dit onderwerp extra misgaat of juist níét fout is. */
  letOp: string
}

const bevatLogaritme = (latexBody: string) => /log/i.test(latexBody)

export const GESPREK_ONDERWERPEN: GesprekOnderwerp[] = [
  {
    slug: 'basis_gx_glog',
    naam: 'Logaritmes differentiëren ($g^x$ en $g\\log(x)$)',
    theorie: '/theorie#kaart-h9-logaritmes',
    diagnose: `Waar loop je vast?
a) Ik weet niet welke regel hierbij hoort.
b) Ik ken de regel wel, maar ik weet niet wat ik met het grondtal moet.
c) Ik heb hem ingevuld, maar mijn antwoord is fout.`,
    trede1: `Bij (a): "Staat de $x$ in de exponent, of staat de $x$ binnen een logaritme?"
Bij (b): "Welk getal is hier het grondtal — het getal dat vastligt, niet de $x$?"
Bij (c): "Staat er in de exponent (of binnen de log) alleen de variabele, of staat er meer?"`,
    trede2: `Machtvorm: "Bij $g^x$ blijft de macht bij differentiëren gewoon staan. Er komt één ding bij: $\\ln$ van het grondtal."
Logvorm: "Bij $g\\log(x)$ krijg je een breuk. Onderin staat de variabele, keer $\\ln$ van het grondtal."
Staat er meer dan alleen de variabele in de exponent of in de log: "Dan is er ook nog een kern. De afgeleide van die kern komt er als extra factor bij."`,
    trede4:
      'Kijk eens bij de theoriekaart Logaritmes op /theorie#kaart-h9-logaritmes, en bij de uitwerking die hier onder de som staat.',
    letOp: `Dit onderwerp heeft twee vormen. De onderdelen heten hier "buitenkant" en "kern", zonder letter — handig, want bij dit onderwerp heet de opgave zelf soms $g(x)$ of $h(x)$.`,
    voorbeelden: [
      {
        past: (latexBody) => !bevatLogaritme(latexBody),
        functie: '4^x',
        afgeleide: '4^x*ln(4)',
        tekst: `$f(x) = 4^{x}$

Stap 0. Het grondtal $4$ ligt vast en de $x$ staat in de exponent. Dat is geen machtsregel. Schrijf het als een e-macht: $4^{x} = e^{x \\ln 4}$.

Stap 1. Nu is het de kettingregel. De buitenkant is $e^{\\ldots}$, de kern is $x \\ln 4$.

Stap 2. De afgeleide van de buitenkant is $e^{x \\ln 4}$, en dat is weer $4^{x}$. De afgeleide van de kern is $\\ln 4$, want $\\ln 4$ is gewoon een getal.

Stap 3. $f'(x) = 4^{x} \\cdot \\ln(4)$.

Staat er een kern in de exponent, bijvoorbeeld $4^{3x}$? Dan komt de afgeleide van die kern er nog bij: $3 \\cdot 4^{3x} \\cdot \\ln(4)$.`,
      },
      {
        past: bevatLogaritme,
        functie: 'ln(x)/ln(5)',
        afgeleide: '1/(x*ln(5))',
        tekst: `$f(x) = {}^{5}\\!\\log(x)$

Stap 0. Er staat een logaritme met grondtal $5$. Dat grondtal is geen $e$, dus de afgeleide is niet zomaar $\\tfrac{1}{x}$.

Stap 1. Schrijf hem om naar $\\ln$: \${}^{5}\\!\\log(x) = \\dfrac{\\ln(x)}{\\ln(5)}$.

Stap 2. $\\ln(5)$ is een getal, dus dat blijft als deler staan. De afgeleide van $\\ln(x)$ is $\\dfrac{1}{x}$.

Stap 3. $f'(x) = \\dfrac{1}{x \\ln(5)}$.

Staat er iets anders dan alleen de variabele in de log, bijvoorbeeld \${}^{5}\\!\\log(4x+3)$? Dan deel je door wat erin staat en vermenigvuldig je met de afgeleide daarvan: $\\dfrac{4}{(4x+3)\\ln(5)}$.`,
      },
    ],
  },
  {
    slug: 'twee_polynomen',
    naam: 'Productregel: twee polynomen',
    theorie: '/theorie/productregel',
    diagnose: `Waar loop je vast?
a) Ik weet niet welke regel hierbij hoort.
b) Ik weet niet wat ik $g$ en $h$ moet noemen.
c) Ik heb $g$ en $h$, maar ik kom er met de formule niet uit.`,
    trede1: `Bij (a): "Staat er tussen de twee haakjes een plus of een min, of staan ze gewoon naast elkaar?"
Bij (b): "Hoeveel losse stukken met haakjes zie je? En welk stuk staat er vooraan?"
Bij (c): "In de formule staan twee producten. Hoeveel losse afgeleiden heb je daarvoor nodig?"`,
    trede2: `"Twee stukken naast elkaar zonder plus of min ertussen: dat is keer. Dus de productregel."
"Het eerste stuk noem je $g$, het tweede $h$. Welke het eerste is maakt niet uit voor het antwoord, als je het maar consequent doet."
"In de formule $f' = g' \\cdot h + g \\cdot h'$ is het steeds: de één afgeleid, de ander niet. En er staat een plus tussen, geen min — die min hoort bij de quotiëntregel."`,
    trede4:
      'Kijk eens op /theorie/productregel: daar staan het stappenplan en drie uitgewerkte voorbeelden. En onder deze som staat de uitwerking stap voor stap.',
    letOp: `Het verwachte antwoord blijft hier in de vorm van de productregel staan; uitwerken hoeft niet. Een leerling die alles uitwerkt tot één polynoom heeft het ook goed. Zeg dus nooit dat uitwerken fout is.`,
    voorbeelden: [
      {
        past: () => true,
        functie: '(x^3-2x)*(4x+1)',
        afgeleide: '(3x^2-2)*(4x+1)+(x^3-2x)*4',
        delen: [
          { functie: 'x^3-2x', afgeleide: '3x^2-2' },
          { functie: '4x+1', afgeleide: '4' },
        ],
        tekst: `$f(x) = (x^{3} - 2x)(4x + 1)$

Stap 0. Er staan twee stukken naast elkaar, zonder plus of min ertussen: $x^{3} - 2x$ en $4x + 1$. Dat is de productregel.

Stap 1. $g(x) = x^{3} - 2x$ en $h(x) = 4x + 1$.

Stap 2. $g'(x) = 3x^{2} - 2$ en $h'(x) = 4$.

Stap 3. $f'(x) = (3x^{2} - 2)(4x + 1) + (x^{3} - 2x) \\cdot 4$.

Zo mag je hem laten staan. Werk je hem uit, dan krijg je $16x^{3} + 3x^{2} - 16x - 2$. Allebei goed.`,
      },
    ],
  },
  {
    slug: 'eenvoudige_breuk',
    naam: 'Quotiëntregel: eenvoudige breuk',
    theorie: '/theorie/quotientregel',
    diagnose: `Waar loop je vast?
a) Ik weet niet welke regel hierbij hoort.
b) Ik weet niet wat ik $g$ en $h$ moet noemen.
c) Ik heb hem ingevuld, maar mijn antwoord klopt niet.`,
    trede1: `Bij (a): "Staat er een breukstreep met de variabele boven én onder?"
Bij (b): "Wat staat er boven de streep, en wat eronder?"
Bij (c): "Staat in jouw teller een min of een plus tussen de twee producten? En wat heb je onder de streep staan?"`,
    trede2: `"De variabele staat boven én onder de streep. Dan is het de quotiëntregel. En onthoud: de noemer mag niet nul zijn."
"Boven de streep is $g$, onder de streep is $h$. Altijd in die volgorde — hier maakt het wél uit, anders klopt het teken niet."
"In $f' = \\dfrac{g' \\cdot h - g \\cdot h'}{h^{2}}$ staat een min, en de volgorde ligt vast. Onder de streep komt de hele oude noemer in het kwadraat — niet de afgeleide daarvan."`,
    trede4:
      'Kijk eens op /theorie/quotientregel: daar staan het stappenplan en drie uitgewerkte voorbeelden. En onder deze som staat de uitwerking stap voor stap.',
    letOp: `Alle sommen hier hebben de vorm van een breuk met boven en onder een lineair stuk, en het antwoord is steeds een getal gedeeld door de oude noemer in het kwadraat: de variabele valt in de teller weg. Daar twijfelen leerlingen over ("er moet toch nog een $x$ in?"). Je mag dat gerust benoemen als geruststelling; dat verklapt het antwoord niet.`,
    voorbeelden: [
      {
        past: () => true,
        functie: '(4x+3)/(x-1)',
        afgeleide: '-7/((x-1)^2)',
        delen: [
          { functie: '4x+3', afgeleide: '4' },
          { functie: 'x-1', afgeleide: '1' },
        ],
        tekst: `$f(x) = \\dfrac{4x + 3}{x - 1}$

Stap 0. Er staat een breukstreep met $x$ erboven en eronder. Dat is de quotiëntregel. De noemer mag niet nul zijn, dus $x \\neq 1$.

Stap 1. $g(x) = 4x + 3$ (de teller) en $h(x) = x - 1$ (de noemer).

Stap 2. $g'(x) = 4$ en $h'(x) = 1$.

Stap 3. $f'(x) = \\dfrac{4(x-1) - (4x+3) \\cdot 1}{(x-1)^{2}} = \\dfrac{4x - 4 - 4x - 3}{(x-1)^{2}} = \\dfrac{-7}{(x-1)^{2}}$.

Zie je dat de $x$ in de teller wegvalt? Bij dit soort breuken hoort dat zo. Onder de streep blijft gewoon de oude noemer staan, in het kwadraat.`,
      },
    ],
  },
]

/** Het onderwerp bij een soort som, of `null` als de chat daar niet over gaat. */
export function onderwerpVoorSoort(clusterSlug: string | null | undefined): GesprekOnderwerp | null {
  if (!clusterSlug) return null
  return GESPREK_ONDERWERPEN.find((o) => o.slug === clusterSlug) ?? null
}

/** De voorbeeldsom die bij de vorm van déze som hoort. */
export function voorbeeldVoorSom(
  onderwerp: GesprekOnderwerp,
  latexBody: string,
): Voorbeeldsom {
  return onderwerp.voorbeelden.find((v) => v.past(latexBody)) ?? onderwerp.voorbeelden[0]
}

/**
 * Elke afgeleide die in dit voorbeeld voorkomt: die van de hele functie en
 * die van de onderdelen. Alleen deze mogen bij de leerling terechtkomen; zie
 * `gesprek-controle.ts`.
 */
export function afgeleidenVanVoorbeeld(
  voorbeeld: Voorbeeldsom,
): { functie: string; afgeleide: string }[] {
  return [
    { functie: voorbeeld.functie, afgeleide: voorbeeld.afgeleide },
    ...(voorbeeld.delen ?? []),
  ]
}
