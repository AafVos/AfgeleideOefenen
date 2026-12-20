/**
 * Staat het gesprek bij een fout antwoord aan? (AFG-1175)
 *
 * Standaard uit, net als `oefenIndeling()` in
 * `src/lib/practice/oefenen-indeling.ts`. Zo kan de feature in stukken naar
 * `main` zonder dat een leerling er iets van ziet, en zet de Developer hem
 * pas aan als Aaf ja zegt (regelboek 2a, stap 6).
 *
 * `'beheerder'` (AFG-1182) is de tussenstap: Aaf wil de echte Gemini eerst
 * zelf uitproberen voordat een leerling de hulpknop ziet. In die stand gaat
 * `gesprekMagBijSoort` alleen aan voor `role === 'admin'` — de dagrem
 * (`gesprek-rem.ts`) geldt onverkort, ook voor haar.
 */

import { onderwerpVoorSoort } from './gesprek-onderwerpen'

export type GesprekStand = 'uit' | 'beheerder' | 'aan'

export function gesprekStand(): GesprekStand {
  return 'beheerder'
}

/**
 * Mag deze leerling bij déze soort som een gesprek beginnen?
 *
 * Alle voorwaarden moeten kloppen: de schakelaar staat niet op `'uit'`, in de
 * stand `'beheerder'` is dit account een `admin`, en we hebben voor dit
 * onderwerp uitgeschreven inhoud (AFG-1163). Buiten die onderwerpen zou de
 * bot zelf wiskunde moeten verzinnen, en dat is precies wat niet mag.
 */
export function gesprekMagBijSoort(
  clusterSlug: string | null | undefined,
  role: string | null | undefined,
): boolean {
  const stand = gesprekStand()
  if (stand === 'uit') return false
  if (stand === 'beheerder' && role !== 'admin') return false
  return onderwerpVoorSoort(clusterSlug) !== null
}
