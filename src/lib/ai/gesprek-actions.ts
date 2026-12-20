'use server'

/**
 * De ingang van het gesprek vanaf het scherm (AFG-1175).
 *
 * Dun met opzet: inloggen, de schakelaar, de rem, de som erbij zoeken, en
 * daarna `volgendeBeurt`. Alles wat te redeneren valt staat in `gesprek.ts`
 * en is daar los te testen.
 *
 * Het gesprek komt elke beurt vanaf de browser mee en gaat daarna weg. Er
 * wordt niets van opgeslagen — geen tabel, geen logregel met wat een leerling
 * typte. Zie `gesprek-rem.ts` voor het enige wat wél in de database komt: hoe
 * vaak er vandaag iets gevraagd is.
 */

import { onderwerpVoorSoort } from '@/lib/ai/gesprek-onderwerpen'
import { REM_BERICHT, telGesprekBericht } from '@/lib/ai/gesprek-rem'
import {
  gesprekMagBijSoort,
  gesprekMagVoorAccount,
  gesprekStand,
} from '@/lib/ai/gesprek-schakelaar'
import { volgendeBeurt, type GespreksBeurt } from '@/lib/ai/gesprek'
import { isBeheerder } from '@/lib/supabase/admin'
import { createClient, createServiceRoleClient } from '@/lib/supabase/server'

const ER_GING_IETS_MIS =
  'Het lukte even niet om te antwoorden. Probeer het zo nog eens, of kijk bij de uitwerking onder de som.'

export type GesprekBeurtResultaat =
  | { kind: 'antwoord'; tekst: string; trede: number }
  /** De rem van vandaag, of iets anders waardoor er geen gesprek is. */
  | { kind: 'rustig'; tekst: string }
  | { kind: 'uit' }

/** Hoeveel beurten de browser hoogstens mag meesturen. */
const MAX_BEURTEN_IN = 40
/** Hoe lang één bericht van een leerling mag zijn. */
const MAX_TEKENS = 1000

function schoonBeurten(ruw: unknown): GespreksBeurt[] {
  if (!Array.isArray(ruw)) return []
  return ruw
    .filter(
      (b): b is GespreksBeurt =>
        !!b &&
        typeof b === 'object' &&
        ((b as GespreksBeurt).rol === 'leerling' || (b as GespreksBeurt).rol === 'bot') &&
        typeof (b as GespreksBeurt).tekst === 'string',
    )
    .slice(-MAX_BEURTEN_IN)
    .map((b) => ({ rol: b.rol, tekst: b.tekst.slice(0, MAX_TEKENS) }))
}

export async function gesprekBeurtAction(
  questionId: string,
  foutAntwoord: string,
  beurten: unknown,
): Promise<GesprekBeurtResultaat> {
  const db = await createClient()
  const {
    data: { user },
  } = await db.auth.getUser()
  if (!user) return { kind: 'uit' }

  // Staat de schakelaar op 'beheerder', dan ziet alleen een admin-account het
  // gesprek (AFG-1183). De rol zoeken we hier op — alleen als de stand erom
  // vraagt — zodat `gesprek-schakelaar.ts` zelf geen database nodig heeft.
  const beheerder = gesprekStand() === 'beheerder' ? await isBeheerder(db, user.id) : false
  if (!gesprekMagVoorAccount(beheerder)) return { kind: 'uit' }

  const { data: vraag } = await db
    .from('questions_new')
    .select('id, latex_body, answer, answer_alternatives, cluster_id')
    .eq('id', questionId)
    .maybeSingle()
  if (!vraag) return { kind: 'uit' }

  const { data: cluster } = await db
    .from('topic_clusters_new')
    .select('slug')
    .eq('id', vraag.cluster_id)
    .maybeSingle()

  if (!gesprekMagBijSoort(cluster?.slug, beheerder)) return { kind: 'uit' }
  const onderwerp = onderwerpVoorSoort(cluster?.slug)
  if (!onderwerp) return { kind: 'uit' }

  const schoon = schoonBeurten(beurten)

  // De openingsvraag kost niets en gaat buiten Gemini om; die hoeft niet mee
  // te tellen voor de rem.
  if (schoon.some((b) => b.rol === 'leerling')) {
    const { mag } = await telGesprekBericht(createServiceRoleClient(), user.id)
    if (!mag) return { kind: 'rustig', tekst: REM_BERICHT }
  }

  try {
    const uitslag = await volgendeBeurt({
      onderwerp,
      latexBody: vraag.latex_body ?? '',
      antwoordVanLeerling: foutAntwoord.slice(0, MAX_TEKENS),
      juisteAntwoord: vraag.answer ?? '',
      alternatieven: vraag.answer_alternatives ?? [],
      beurten: schoon,
    })
    return { kind: 'antwoord', tekst: uitslag.tekst, trede: uitslag.trede }
  } catch (e) {
    console.error('[gesprek] beurt viel om:', e)
    return { kind: 'rustig', tekst: ER_GING_IETS_MIS }
  }
}
