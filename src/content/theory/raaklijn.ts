/**
 * Eigen uitlegpagina voor de raaklijn: `/theorie/raaklijn`.
 *
 * De overzichtskaart op `/theorie` staat in hoofdstuk 15 (anker `kaart-h15-raaklijn`).
 * Deze pagina is het adres dat de raaklijn bij naam noemt.
 */

export const RAAKLIJN_PAD = '/theorie/raaklijn'

export const RAAKLIJN_TITEL = 'Raaklijn oefenen'

/**
 * Zoektitel in het tabblad en bij delen (AFG-1097, zelfde lijn als AFG-889):
 * letterlijk de leerlingvraag, zodat chatbots en zoekmachines deze pagina
 * herkennen. `RAAKLIJN_TITEL` blijft de koptekst op de pagina zelf en op de
 * overzichtskaart.
 */
export const RAAKLIJN_ZOEKTITEL = 'Vergelijking van de raaklijn berekenen vwo'

export const RAAKLIJN_OMSCHRIJVING =
  "Vergelijking van de raaklijn berekenen vwo — met y = f(a) + f′(a)·(x − a). Stappenplan en drie uitgewerkte voorbeelden, daarna zelf oefenen."

/**
 * Antwoord-eerst: de kernzin die bovenaan de pagina staat, vóór de lange
 * uitleg. Chatbots en zoekmachines citeren deze zin het eerst (AFG-1097).
 */
export const RAAKLIJN_ANTWOORD_EERST =
  'Bij de raaklijn in x = a geldt y = f(a) + f′(a)·(x − a).'

export type RaaklijnVraag = {
  vraag: string
  antwoord: string
}

/**
 * FAQPage-vragen voor de JSON-LD op deze pagina (AFG-1097). De antwoorden
 * herhalen alleen wat al zichtbaar op de pagina staat.
 */
export const RAAKLIJN_FAQ: RaaklijnVraag[] = [
  {
    vraag: 'Wat is de raaklijn aan een grafiek?',
    antwoord:
      'De raaklijn is de rechte lijn die de grafiek in één punt raakt en daar dezelfde helling heeft als de grafiek.',
  },
  {
    vraag: 'Wat is de formule van de raaklijn?',
    antwoord:
      "y = f(a) + f'(a)·(x − a), waarbij a de x-coördinaat van het raakpunt is, f(a) de y-coördinaat van dat punt en f'(a) de helling in dat punt.",
  },
  {
    vraag: 'Wat is de kern van het bepalen van een raaklijn in één zin?',
    antwoord: 'Bij de raaklijn in x = a geldt y = f(a) + f′(a)·(x − a).',
  },
]

/**
 * Hoofdstuk 15, onderwerp "Hoeken en rakende grafieken".
 * De examentraining blijft dicht.
 */
export const RAAKLIJN_OEFENEN = '/oefenen?chapter=h15&topic=h15_raakproblemen'

/**
 * f is de functie, a de x van het raakpunt.
 * Twee losse regels, zodat een telefoon ze kan afbreken.
 */
export const RAAKLIJN_FORMULE = [
  "\\text{helling in } x = a \\text{ is } f'(a)",
  "y = f(a) + f'(a)\\,(x - a)",
] as const

export type RaaklijnStap = {
  n: 0 | 1 | 2 | 3
  tekst: string
}

export const RAAKLIJN_STAPPEN: RaaklijnStap[] = [
  {
    n: 0,
    tekst:
      'Je zoekt de raaklijn in één punt van de grafiek. Die lijn raakt de grafiek daar en heeft dezelfde helling als de grafiek.',
  },
  {
    n: 1,
    tekst:
      'Noem de $x$ van het raakpunt $a$. Reken $f(a)$ uit, dat is de $y$ van het punt. Bepaal ook $f\'(x)$.',
  },
  {
    n: 2,
    tekst: "Reken de helling uit: vul $a$ in de afgeleide in. Die helling is $f'(a)$.",
  },
  {
    n: 3,
    tekst:
      "Schrijf de lijn: $y = f(a) + f'(a)\\,(x - a)$. Werk de haakjes uit tot een vorm $y = px + q$.",
  },
]

export type RaaklijnVoorbeeld = {
  opgave: string
  stappen: string[]
  antwoord: string
}

/**
 * Eigen voorbeelden, nagerekend op 14 oktober 2026.
 * Niet dezelfde sommen als op de overzichtskaart ($x^2$ in $x = 3$ en $x^3$ in $x = 1$).
 *
 * 1. $f(x) = x^2 + 3x$ in $x = 1$. $f(1) = 4$, $f'(x) = 2x + 3$, $f'(1) = 5$.
 *    $y = 4 + 5(x - 1) = 5x - 1$.
 * 2. $f(x) = x^3 - 4x$ in $x = 2$. $f(2) = 0$, $f'(x) = 3x^2 - 4$, $f'(2) = 8$.
 *    $y = 8(x - 2) = 8x - 16$.
 * 3. $f(x) = 2x^2 - x + 1$ in $x = 0$. $f(0) = 1$, $f'(x) = 4x - 1$, $f'(0) = -1$.
 *    $y = 1 - x$.
 */
export const RAAKLIJN_VOORBEELDEN: RaaklijnVoorbeeld[] = [
  {
    opgave: 'f(x) = x^2 + 3x \\text{ in } x = 1',
    stappen: [
      'Stap 0. Je zoekt de raaklijn aan de grafiek van $f$ in het punt met $x = 1$.',
      "Stap 1. $f(1) = 1 + 3 = 4$. En $f'(x) = 2x + 3$.",
      "Stap 2. De helling is $f'(1) = 2 + 3 = 5$.",
      'Stap 3. $y = 4 + 5(x - 1) = 4 + 5x - 5 = 5x - 1$.',
    ],
    antwoord: 'y = 5x - 1',
  },
  {
    opgave: 'f(x) = x^3 - 4x \\text{ in } x = 2',
    stappen: [
      'Stap 0. Je zoekt de raaklijn aan de grafiek van $f$ in het punt met $x = 2$.',
      "Stap 1. $f(2) = 8 - 8 = 0$. En $f'(x) = 3x^2 - 4$.",
      "Stap 2. De helling is $f'(2) = 12 - 4 = 8$.",
      'Stap 3. $y = 0 + 8(x - 2) = 8x - 16$.',
    ],
    antwoord: 'y = 8x - 16',
  },
  {
    opgave: 'f(x) = 2x^2 - x + 1 \\text{ in } x = 0',
    stappen: [
      'Stap 0. Je zoekt de raaklijn aan de grafiek van $f$ in het punt met $x = 0$.',
      "Stap 1. $f(0) = 1$. En $f'(x) = 4x - 1$.",
      "Stap 2. De helling is $f'(0) = -1$.",
      'Stap 3. $y = 1 + (-1)(x - 0) = 1 - x$.',
    ],
    antwoord: 'y = 1 - x',
  },
]
