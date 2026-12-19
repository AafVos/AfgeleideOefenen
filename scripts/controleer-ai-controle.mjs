/**
 * Kijkt of de extra AI-controle bij een fout antwoord nog werkt (AFG-1162).
 *
 *   SUPABASE_DB_URL=... node scripts/controleer-ai-controle.mjs
 *
 * Twee signalen, allebei over de afgelopen zeven dagen:
 *
 *  1. staan er rijen in `ai_controle_fouten`? Dan is de aanroep naar Gemini
 *     echt misgegaan, en staat de foutmelding erbij;
 *  2. kwamen er genoeg foute antwoorden binnen zonder dat er ook maar één
 *     nieuwe rij in `known_wrong_answers_new` bij kwam? Dan ligt de controle
 *     stil op een manier die signaal 1 niet opmerkt.
 *
 * Signaal 2 is het vangnet dat er in november 2026 niet was: de controle lag
 * toen zeven weken stil, en niemand zag het omdat de fout alleen in
 * `console.error` terechtkwam.
 *
 * Alleen lezen: twee selects, verder niets. Deze database draagt de echte
 * accounts en voortgang van leerlingen. Er gaan alleen aantallen en
 * technische foutmeldingen naar buiten, nooit een antwoord van een leerling.
 *
 * Afsluitcodes, net als scripts/controleer-migraties.mjs:
 *   0  de controle doet het
 *   2  er is iets mis (de uitleg staat op stdout)
 *   1  de controle zelf ging mis (geen verbinding, tabel weg)
 */
import { execFileSync } from 'node:child_process'

const url = process.env.SUPABASE_DB_URL ?? ''

/** Hoeveel foute antwoorden er minstens moeten zijn voor signaal 2. */
const GENOEG_FOUTE_ANTWOORDEN = 20
/** Over hoeveel dagen we terugkijken. */
const DAGEN = 7

if (!url) {
  console.error(
    'Geen SUPABASE_DB_URL. Zonder verbindingsgegevens kan dit script niet nakijken of de extra controle werkt.',
  )
  process.exit(1)
}

/** Het wachtwoord apart, want psql drukt bij een fout soms losse stukken af. */
let wachtwoord = ''
try {
  wachtwoord = new URL(url).password
} catch {
  // Geen geldige URL; dan valt er ook geen wachtwoord uit te halen.
}

/**
 * Deze repo is openbaar, en het logboek van een run dus ook. Wat psql bij een
 * fout afdrukt kan de verbindingsgegevens bevatten; die halen we eruit.
 */
function schoon(tekst) {
  const zonderUrl = tekst
    .split(url)
    .join('<verbindingsgegevens weggelaten>')
    .replace(/postgres(ql)?:\/\/\S+/gi, '<verbindingsgegevens weggelaten>')

  if (!wachtwoord) return zonderUrl
  return zonderUrl.split(wachtwoord).join('<wachtwoord weggelaten>')
}

function vraag(sql) {
  return execFileSync(
    'psql',
    [
      url,
      '--no-psqlrc',
      '--tuples-only',
      '--no-align',
      '--quiet',
      '--field-separator=|',
      '-v',
      'ON_ERROR_STOP=1',
      '-c',
      sql,
    ],
    {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, PGCONNECT_TIMEOUT: '20' },
    },
  )
    .split('\n')
    .map((regel) => regel.trim())
    .filter(Boolean)
}

const BESTAAT_SQL = `select to_regclass('public.ai_controle_fouten') is not null`

const FOUTEN_SQL = `
  select dag || '|' || site || '|' || fase || '|' || aantal || '|' || replace(melding, '|', '/')
  from public.ai_controle_fouten
  where dag >= (now() at time zone 'Europe/Amsterdam')::date - ${DAGEN}
  order by dag desc, aantal desc
  limit 20
`

const STAND_SQL = `
  select
    (select count(*) from public.session_answers_new
      where answered_at >= now() - interval '${DAGEN} days' and not is_correct)
    || '|' ||
    (select count(*) from public.known_wrong_answers_new
      where created_at >= now() - interval '${DAGEN} days')
`

let fouten = []
let stand
try {
  // `ai_controle_fouten` komt uit migratie 0100. Draait die nog niet op de
  // database, dan slaan we signaal 1 over in plaats van rood te worden.
  if (vraag(BESTAAT_SQL)[0] === 't') fouten = vraag(FOUTEN_SQL)
  stand = vraag(STAND_SQL)
} catch (err) {
  const fout = err instanceof Error ? `${err.message}\n${err.stderr ?? ''}` : String(err)
  console.error('De database uitlezen lukte niet.')
  console.error(schoon(fout))
  process.exit(1)
}

const [fouteAntwoordenRuw, nieuweRijenRuw] = (stand[0] ?? '').split('|')
const fouteAntwoorden = Number(fouteAntwoordenRuw)
const nieuweRijen = Number(nieuweRijenRuw)

if (!Number.isFinite(fouteAntwoorden) || !Number.isFinite(nieuweRijen)) {
  console.error('De aantallen kwamen er niet uit zoals verwacht; kijk er met de hand naar.')
  process.exit(1)
}

const stilgevallen = fouteAntwoorden >= GENOEG_FOUTE_ANTWOORDEN && nieuweRijen === 0

if (fouten.length === 0 && !stilgevallen) {
  console.log(
    `De extra controle doet het: ${fouteAntwoorden} foute antwoorden en ${nieuweRijen} nieuwe uitleg-rijen in ${DAGEN} dagen, geen mislukte aanroepen.`,
  )
  process.exit(0)
}

console.log(`Over de afgelopen ${DAGEN} dagen:`)
console.log(`- foute antwoorden: ${fouteAntwoorden}`)
console.log(`- nieuwe rijen in known_wrong_answers_new: ${nieuweRijen}`)
console.log('')

if (fouten.length > 0) {
  console.log('Mislukte aanroepen (dag | site | fase | aantal | melding):')
  for (const regel of fouten) console.log(`  ${regel}`)
  console.log('')
}

if (stilgevallen) {
  console.log(
    `Er kwamen ${fouteAntwoorden} foute antwoorden binnen en geen enkele nieuwe uitleg-rij.`,
  )
  console.log(
    'Dat past bij een extra controle die helemaal niets meer teruggeeft, ook al staat er geen mislukte aanroep bij.',
  )
}

process.exit(2)
