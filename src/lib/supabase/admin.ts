import { createClient } from './server'

type DB = Awaited<ReturnType<typeof createClient>>

/**
 * Is deze gebruiker beheerder?
 *
 * Geeft `false` in plaats van een foutmelding, voor plekken die alleen iets
 * wel of niet laten zien (AFG-1183) in plaats van iets te veranderen.
 */
export async function isBeheerder(db: DB, userId: string): Promise<boolean> {
  const { data: profile } = await db
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()
  return profile?.role === 'admin'
}

/**
 * Controleert dat de bezoeker beheerder is, en geeft anders een foutmelding.
 *
 * Server actions zijn met hun eigen adres aan te roepen, dus een poortje op
 * `/admin` beschermt ze niet. Elke actie die iets in het beheergedeelte
 * verandert, controleert het daarom zelf.
 */
export async function assertAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Niet ingelogd.')

  if (!(await isBeheerder(supabase, user.id))) throw new Error('Geen toegang.')

  return { supabase, userId: user.id }
}
