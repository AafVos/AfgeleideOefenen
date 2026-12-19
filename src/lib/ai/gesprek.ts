/**
 * Eén beurt van het gesprek bij een fout antwoord (AFG-1175).
 *
 * Hier komt alles samen: welke trede van de hintladder aan de beurt is, of
 * het model überhaupt nodig is, en of wat eruit komt naar de leerling mag.
 *
 * Twee dingen die bewust níét van het model zijn:
 *
 * - **De trede.** Die telt de server uit het aantal beurten dat de bot al
 *   gehad heeft. Zo kan de bot niet vooruitlopen naar het voorbeeld, en krijgt
 *   hij ook niet te lezen wat op de volgende trede staat.
 * - **De wiskunde.** De openingsvraag en de voorbeeldsom gaan buiten Gemini
 *   om: die staan letterlijk in `gesprek-onderwerpen.ts`, nagerekend door de
 *   Vakdidacticus. Dat scheelt twee aanroepen per gesprek en, belangrijker,
 *   het kán niet misgaan.
 *
 * Wat het model wél doet: lezen wat de leerling schrijft, de juiste variant
 * van de trede kiezen, en hem in eigen woorden zeggen. Komt daar iets uit dat
 * de controle niet haalt, dan krijgt de leerling de vaste tekst van zijn
 * trede — nooit een foutmelding over de AI.
 *
 * Het gesprek zelf wordt nergens bewaard (akkoord van Aaf bij AFG-1157): de
 * beurten komen met het verzoek mee en gaan daarna weg. Alleen het aantal
 * berichten van vandaag staat in de database, voor de rem.
 */

import { generateChat, type GespreksBeurt } from './gemini'
import { controleerUitgaandeTekst, type ToegestaneAfgeleide } from './gesprek-controle'
import { voorbeeldVoorSom, type GesprekOnderwerp } from './gesprek-onderwerpen'
import {
  bouwGesprekInstructie,
  tekstVanTrede,
  type SomContext,
  type Trede,
} from './gesprek-prompt'
import { gesprekIsStubbed, stubGesprekAntwoord } from './stub'

export type { GespreksBeurt }

export type GesprekVraag = {
  onderwerp: GesprekOnderwerp
  latexBody: string
  antwoordVanLeerling: string
  /** Het goede antwoord — alleen om te controleren dat het niet lekt. */
  juisteAntwoord: string
  alternatieven?: string[]
  /** Alles wat de leerling en de bot tot nu toe gezegd hebben. */
  beurten: GespreksBeurt[]
}

export type GesprekUitslag = {
  tekst: string
  trede: Trede
  /**
   * Waarom de vaste tekst van de trede gebruikt is in plaats van die van het
   * model. `null` als het gewoon goed ging. Handig bij het meekijken; dit
   * gaat niet naar de leerling.
   */
  terugvalReden: string | null
}

/** De hoogste trede: daarna blijft het doorverwijzen naar de theorie. */
const LAATSTE_TREDE = 4

/**
 * Welke trede aan de beurt is: één per beurt van de bot, en daarna blijft hij
 * op de laatste staan.
 */
export function tredeVoorBeurt(beurten: GespreksBeurt[]): Trede {
  const alGehad = beurten.filter((b) => b.rol === 'bot').length
  return Math.min(alGehad, LAATSTE_TREDE) as Trede
}

/** Trede 0 en 3 zijn vaste tekst: daar hoeft Gemini niet aan te pas te komen. */
function tredeZonderModel(trede: Trede): boolean {
  return trede === 0 || trede === 3
}

/**
 * Wat er in deze beurt over afgeleiden gezegd mag worden: alleen de
 * voorbeeldsom, en alleen op de trede waar die voorgedaan wordt.
 */
function toegestaneAfgeleiden(
  onderwerp: GesprekOnderwerp,
  latexBody: string,
  trede: Trede,
): ToegestaneAfgeleide[] {
  if (trede !== 3) return []
  const voorbeeld = voorbeeldVoorSom(onderwerp, latexBody)
  return [{ functie: voorbeeld.functie, afgeleide: voorbeeld.afgeleide }]
}

export async function volgendeBeurt(
  vraag: GesprekVraag,
  opties: { signal?: AbortSignal; roep?: typeof generateChat } = {},
): Promise<GesprekUitslag> {
  const trede = tredeVoorBeurt(vraag.beurten)
  const context: SomContext = {
    latexBody: vraag.latexBody,
    antwoordVanLeerling: vraag.antwoordVanLeerling,
    onderwerp: vraag.onderwerp,
  }
  const vasteTekst = tekstVanTrede(vraag.onderwerp, trede, vraag.latexBody)

  // Trede 0 (de openingsvraag) en trede 3 (de voorbeeldsom) zijn woord voor
  // woord uitgeschreven. Die gaan direct naar de leerling.
  if (tredeZonderModel(trede)) {
    return { tekst: vasteTekst, trede, terugvalReden: null }
  }

  if (gesprekIsStubbed()) {
    return { tekst: stubGesprekAntwoord(vasteTekst), trede, terugvalReden: null }
  }

  const roep = opties.roep ?? generateChat
  const antwoord = await roep(
    {
      systemInstruction: bouwGesprekInstructie(context, trede),
      beurten: vraag.beurten,
    },
    { signal: opties.signal },
  )

  if (!antwoord.ok) {
    console.error('[gesprek] Gemini gaf geen antwoord:', antwoord.error)
    return { tekst: vasteTekst, trede, terugvalReden: antwoord.error }
  }

  const uitslag = controleerUitgaandeTekst({
    tekst: antwoord.tekst,
    antwoord: vraag.juisteAntwoord,
    alternatieven: vraag.alternatieven,
    toegestaneAfgeleiden: toegestaneAfgeleiden(vraag.onderwerp, vraag.latexBody, trede),
  })
  if (!uitslag.ok) {
    return { tekst: vasteTekst, trede, terugvalReden: uitslag.reden }
  }

  return { tekst: antwoord.tekst, trede, terugvalReden: null }
}
