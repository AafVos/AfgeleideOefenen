/**
 * Staat het gesprek bij een fout antwoord aan? (AFG-1175)
 *
 * Standaard uit, net als `oefenIndeling()` in
 * `src/lib/practice/oefenen-indeling.ts`. Zo kan de feature in stukken naar
 * `main` zonder dat een leerling er iets van ziet, en zet de Developer hem
 * pas aan als Aaf ja zegt (regelboek 2a, stap 6).
 *
 * Drie standen:
 * - `'uit'`: niemand ziet een gesprek.
 * - `'beheerder'`: alleen een account met `profiles.role === 'admin'` ziet het
 *   (AFG-1183), zodat Aaf hem eerst zelf met de echte Gemini kan proberen.
 * - `'aan'`: iedereen die is ingelogd.
 *
 * Omzetten: laat `gesprekStand()` een andere stand teruggeven. Meer is er niet.
 */

import { onderwerpVoorSoort } from './gesprek-onderwerpen'

export type GesprekStand = 'uit' | 'aan' | 'beheerder'

export function gesprekStand(): GesprekStand {
  return 'beheerder'
}

/**
 * Mag dit account überhaupt een gesprek zien, los van de soort som?
 *
 * Staat los van `gesprekMagBijSoort` zodat de server er meteen mee kan
 * stoppen: een leerling hoeft bij stand `'beheerder'` niet eerst de som en de
 * soort uit de database te halen voor iets wat hij toch niet te zien krijgt.
 */
export function gesprekMagVoorAccount(isBeheerder: boolean): boolean {
  const stand = gesprekStand()
  if (stand === 'aan') return true
  return stand === 'beheerder' && isBeheerder
}

/**
 * Mag deze leerling bij déze soort som een gesprek beginnen?
 *
 * Drie voorwaarden, allemaal nodig: de schakelaar staat aan, dit account mag
 * hem zien, én we hebben voor dit onderwerp uitgeschreven inhoud (AFG-1163).
 * Buiten die onderwerpen zou de bot zelf wiskunde moeten verzinnen, en dat is
 * precies wat niet mag.
 */
export function gesprekMagBijSoort(
  clusterSlug: string | null | undefined,
  isBeheerder = false,
): boolean {
  return gesprekMagVoorAccount(isBeheerder) && onderwerpVoorSoort(clusterSlug) !== null
}
