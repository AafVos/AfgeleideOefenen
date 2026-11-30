/**
 * Gooit een fout met de Supabase-foutmelding als die er is.
 *
 * Na elke Supabase-aanroep wordt gecontroleerd of er een fout is; deze
 * helper voorkomt dat die controle overal apart wordt uitgeschreven.
 */
export function gooiAlsFout(
  error: { message: string } | null,
): asserts error is null {
  if (error) throw new Error(error.message)
}

/**
 * Herkent een Postgres-foutcode 23505 (schending van een unieke sleutel),
 * bijvoorbeeld een gebruikersnaam die al bestaat of een dubbele melding.
 *
 * Checkt naast de foutcode ook de tekst, want niet elke foutmelding van
 * Supabase komt met een code erbij.
 */
export function isUniekeSleutelFout(error: { code?: string; message?: string }): boolean {
  return error.code === '23505' || /unique|duplicate key/i.test(error.message ?? '')
}
