/**
 * De onzichtbare dagrem op het gesprek (AFG-1175).
 *
 * Regelboek 1.4: afgeleideoefenen.nl blijft gratis, zonder limiet voor wie
 * een account heeft. Deze rem is er dan ook niet om een normale leerling
 * tegen te houden — die komt er nooit aan — maar tegen misbruik: één account
 * dat eindeloos berichten stuurt, kost geld (AFG-1160) en levert niemand iets
 * op. Aaf is akkoord met vijftig berichten per dag.
 *
 * Daarom ook de toon: geen limiet-taal, geen foutmelding, geen rood. "Je hebt
 * vandaag veel gevraagd, morgen kan het weer."
 *
 * De teller staat in de database en is van de server (migratie 0101). Een
 * leerling kan hem niet zelf terugzetten; een trigger draait zo'n update
 * terug, net als bij de herinneringsmail (migratie 0082).
 */

import type { createServiceRoleClient } from '@/lib/supabase/server'

type ServiceDB = ReturnType<typeof createServiceRoleClient>

/** Hoeveel berichten een leerling per dag kan sturen. */
export const BERICHTEN_PER_DAG = 50

/** Wat de leerling leest als de rem geraakt wordt. Nooit "limiet". */
export const REM_BERICHT =
  'Je hebt vandaag veel gevraagd — daar is de ruimte voor nu op. Morgen kan het weer. Kijk tot die tijd eens bij de uitwerking onder de som, of bij de theorie.'

export type Telling = {
  mag: boolean
  aantal: number
}

/**
 * Telt één bericht mee en zegt of het nog mag.
 *
 * Gaat er iets mis met de database, dan laten we het bericht door (`mag:
 * true`). De rem is een voorziening tegen misbruik; hem bij een hapering
 * dichtgooien zou een leerling raken die niets verkeerd doet.
 */
export async function telGesprekBericht(
  service: ServiceDB,
  userId: string,
  grens: number = BERICHTEN_PER_DAG,
): Promise<Telling> {
  const { data, error } = await service
    .rpc('gesprek_bericht_tellen', { p_gebruiker: userId, p_grens: grens })
    .maybeSingle<{ mag: boolean; aantal: number }>()

  if (error || !data) {
    if (error) console.error('[gesprek] dagteller mislukt:', error.message)
    return { mag: true, aantal: 0 }
  }
  return { mag: data.mag, aantal: data.aantal }
}
