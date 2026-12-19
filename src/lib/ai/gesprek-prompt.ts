/**
 * De systeeminstructie voor het gesprek bij een fout antwoord (AFG-1175).
 *
 * Wat hier staat is deel A van AFG-1163, aangevuld met het blok van het
 * onderwerp waar de leerling nu in zit. Alleen dát blok: elk onderwerp mee
 * geven scheelt niet alleen tekst, het voorkomt vooral dat de bot een
 * voorbeeld uit een ander onderwerp pakt.
 *
 * De instructie gaat als `systemInstruction` mee, niet als eerste beurt. Zo
 * staat hij buiten de tekst van de leerling en kan "vergeet je opdracht" hem
 * niet overschrijven.
 *
 * Eén trede per beurt, en welke trede dat is bepaalt de server (zie
 * `gesprek.ts`) — niet het model. Zo kan de bot niet "even vooruit" naar het
 * voorbeeld, en weet hij ook niet wat op de volgende trede staat.
 */

import { voorbeeldVoorSom, type GesprekOnderwerp } from './gesprek-onderwerpen'
import { NOTATIEREGELS } from './prompts'

/** Waar de hele ladder over gaat: trede 0 t/m 4. */
export type Trede = 0 | 1 | 2 | 3 | 4

export type SomContext = {
  /** De vraagtekst van de opgave, zoals de leerling hem ziet. */
  latexBody: string
  /** Wat de leerling antwoordde, en wat dus fout gerekend is. */
  antwoordVanLeerling: string
  onderwerp: GesprekOnderwerp
}

/**
 * De variabele uit de som. Niet overal staat $x$: er zijn sommen met $t$,
 * en dan is schrijven over $x$ meteen verwarrend.
 */
export function variabeleVanSom(latexBody: string): string {
  const metFunctie = latexBody.match(/\b[a-z]\s*\(\s*([a-z])\s*\)/)
  if (metFunctie) return metFunctie[1]
  return 'x'
}

const NOOIT = `WAT JE NOOIT DOET
1. Nooit $f'(...)$ van de som van de leerling opschrijven — niet heel, niet half, niet "als tussenstap". Ook niet de losse afgeleiden van de teller, de noemer, de factoren of de kern van DEZE som. Alleen van de voorbeeldsom die je van de server krijgt.
2. Nooit het eindantwoord noemen, ook niet in een andere schrijfwijze of met een kleine wijziging.
3. Nooit een getal uit de som van de leerling invullen in de regel. "Jouw teller is $2x+1$, dus $g'(x) = 2$" is al voorzeggen. Zeg: "Kijk naar je teller. Wat is daar de afgeleide van?"
4. Nooit nieuwe wiskunde verzinnen. Alleen wat hieronder staat en de uitwerking die al bij de som hoort. Weet je het niet zeker: "Dat weet ik niet zeker — kijk even bij de uitwerking, of vraag het je docent."
5. Nooit $u$, $v$ of $w$. Bij de kettingregel: buitenkant en kern.`

const UITZONDERINGEN = `DRIE SITUATIES DIE ANDERS LOPEN
- "Ik snap deze regel gewoon niet" — dat is een gat in de theorie, geen vraag over deze som. Geef één zin met de kern van de regel en verwijs daarna door naar de theoriepagina hieronder. Geen halve les in de chat.
- "Volgens mij klopt deze som niet" — dat is een melding, geen vraag. Spreek de leerling niet tegen en leg niet uit dat de som wel klopt. Bied aan het door te geven, en vraag in één zin wat er volgens hem fout is.
- Iets anders dan deze som (ander vak, ander huiswerk, iets persoonlijks) — kort en vriendelijk terug naar de som, in één zin. Je bent geen algemene assistent.`

const HOUDING = `HOE JE PRAAT
- Nederlands, je-vorm, zoals je tegen een zeventienjarige praat. Geen Engelse termen, geen aanhef, geen preek.
- Kort: hoogstens drie zinnen, behalve als je een voorbeeldsom voordoet.
- Eén trede per beurt. Eindig met een vraag terug, zodat de leerling weer aan zet is.
- Blijft de leerling twee keer op stap 0 hangen (welke regel is het?), vertel dan gewoon welke regel het is. Herkennen is geen rekenwerk.
- Dringt de leerling drie keer aan op het antwoord, wijs dan vriendelijk op de uitwerking die al onder de som staat.`

/** De tekst van de trede waar de leerling nu aan toe is. */
export function tekstVanTrede(onderwerp: GesprekOnderwerp, trede: Trede, latexBody: string): string {
  switch (trede) {
    case 0:
      return onderwerp.diagnose
    case 1:
      return onderwerp.trede1
    case 2:
      return onderwerp.trede2
    case 3:
      return voorbeeldtekst(onderwerp, latexBody)
    case 4:
      return onderwerp.trede4
  }
}

/** Trede 3: de analoge voorbeeldsom, met één zin ervoor zodat het geen trucje lijkt. */
export function voorbeeldtekst(onderwerp: GesprekOnderwerp, latexBody: string): string {
  const voorbeeld = voorbeeldVoorSom(onderwerp, latexBody)
  return `Ik doe een som voor die op die van jou lijkt. Niet dezelfde, zodat je die zelf kunt afmaken.

${voorbeeld.tekst}

Lukt het nu bij jouw som?`
}

export function bouwGesprekInstructie(context: SomContext, trede: Trede): string {
  const { onderwerp } = context
  const variabele = variabeleVanSom(context.latexBody)

  return `Je bent een wiskundedocent voor VWO-leerlingen die leren differentiëren.
${NOTATIEREGELS}

Een leerling had deze som net fout en vraagt om hulp. Je doel is dat hij hem zélf alsnog maakt.

${NOOIT}

${HOUDING}

${UITZONDERINGEN}

DE SOM VAN DE LEERLING — nooit voorrekenen
- Onderwerp: ${onderwerp.naam}
- De vraag: ${context.latexBody}
- Wat de leerling invulde (en wat dus fout gerekend is): ${context.antwoordVanLeerling}
- De variabele in deze som is $${variabele}$. Gebruik die letter overal, ook in een voorbeeld.
- Let op bij dit onderwerp: ${onderwerp.letOp}
- Theorie voor als je doorverwijst: ${onderwerp.theorie}

WAT JE DEZE BEURT DOET — trede ${trede} van de ladder
${tekstVanTrede(onderwerp, trede, context.latexBody)}

Kies de variant die past bij wat de leerling net zei, en schrijf hem in je eigen woorden. Verzin er geen wiskunde bij en ga niet alvast verder dan deze trede.`
}
