/**
 * Staat het gesprek bij een fout antwoord aan? (AFG-1175)
 *
 * Standaard uit, net als `oefenIndeling()` in
 * `src/lib/practice/oefenen-indeling.ts`. Zo kan de feature in stukken naar
 * `main` zonder dat een leerling er iets van ziet, en zet de Developer hem
 * pas aan als Aaf ja zegt (regelboek 2a, stap 6).
 *
 * Omzetten: laat `gesprekStand()` `'aan'` teruggeven. Meer is er niet.
 */

import { onderwerpVoorSoort } from './gesprek-onderwerpen'

export type GesprekStand = 'uit' | 'aan'

export function gesprekStand(): GesprekStand {
  return 'uit'
}

/**
 * Mag deze leerling bij déze soort som een gesprek beginnen?
 *
 * Twee voorwaarden, allebei nodig: de schakelaar staat aan, én we hebben voor
 * dit onderwerp uitgeschreven inhoud (AFG-1163). Buiten die onderwerpen zou
 * de bot zelf wiskunde moeten verzinnen, en dat is precies wat niet mag.
 */
export function gesprekMagBijSoort(clusterSlug: string | null | undefined): boolean {
  return gesprekStand() === 'aan' && onderwerpVoorSoort(clusterSlug) !== null
}
