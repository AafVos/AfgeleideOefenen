/**
 * Een mislukte extra AI-controle wegschrijven, zodat hij niet alleen in
 * `console.error` blijft hangen (AFG-1162).
 *
 * Tot nu toe was een kapotte Gemini-aanroep nergens te zien: de controle lag
 * vanaf 1 november 2026 zeven weken stil zonder dat iemand het merkte. De
 * dagelijkse controle `ai-controle-vergelijken.yml` leest deze rijen en maakt
 * er een melding van.
 *
 * Er gaat alleen een technische foutmelding in: nooit het antwoord van een
 * leerling, nooit de vraag, nooit een gebruiker.
 */

import type { SupabaseClient } from '@supabase/supabase-js'

import { SITE_CONFIG } from '@/config/site'
import type { Database } from '@/lib/supabase/types'

/** Waar het misging. Korte vaste namen, zodat de tabel klein blijft. */
export type AiControleFase = 'antwoord-controle'

/** Hoogstens dit aantal tekens gaat de database in; de rest is ruis. */
const MAX_TEKENS = 300

/**
 * Houdt alleen over wat veilig is om te bewaren: één regel, geen
 * verbindingsgegevens of sleutels, en niet langer dan `MAX_TEKENS`.
 */
export function korteMelding(fout: unknown): string {
  const ruw =
    fout instanceof Error ? fout.message : typeof fout === 'string' ? fout : String(fout)
  const eenRegel = ruw.replace(/\s+/g, ' ').trim()
  if (!eenRegel) return 'geen melding'
  // Een sleutel staat in de URL van Gemini (?key=...). Die mag nergens heen.
  const zonderSleutel = eenRegel.replace(/key=[^&\s]+/gi, 'key=<weggelaten>')
  return zonderSleutel.slice(0, MAX_TEKENS)
}

/**
 * Noteert één mislukte controle. Gaat dat zelf ook mis, dan blijft het bij
 * een logregel: een leerling mag hier nooit iets van merken.
 */
export async function noteerAiControleFout(
  db: SupabaseClient<Database> | null,
  fase: AiControleFase,
  fout: unknown,
): Promise<void> {
  if (!db) return
  try {
    const { error } = await db.rpc('ai_controle_fout_melden', {
      p_site: SITE_CONFIG.variant,
      p_fase: fase,
      p_melding: korteMelding(fout),
    })
    if (error) console.error('[ai] fout niet kunnen noteren:', error.code ?? '', error.message ?? '')
  } catch (e) {
    console.error('[ai] fout niet kunnen noteren:', e)
  }
}
