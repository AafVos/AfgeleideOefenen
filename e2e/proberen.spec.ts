import { expect, test } from '@playwright/test'

import { geefAntwoord, testDatabase } from './leerling'

/**
 * Drie sommen zonder account. De opgaven komen uit het testhoofdstuk in
 * `supabase/seed.sql`, zodat de test niet omvalt als de echte oefenstof
 * verandert.
 */
test('drie sommen zonder account, daarna aanmelden @telefoon', async ({ page }) => {
  const db = testDatabase()
  const { count: voor, error } = await db
    .from('session_answers_new')
    .select('id', { count: 'exact', head: true })
  if (error) throw new Error(error.message)

  await page.goto('/nl/theorie/machtsregel')
  await page.getByRole('link', { name: 'Oefen dit onderwerp' }).click()
  await expect(page).toHaveURL(/\/nl\/proberen\?chapter=h2&topic=h2_termsgewijs&van=theorie$/)
  await expect(page).not.toHaveURL(/inloggen/)
  await expect(page.getByText(/Som 1 van /)).toBeVisible()

  await page.goto(
    '/nl/proberen?chapter=e2e&topic=e2e_beheersen&cluster=e2e_rij',
  )
  await expect(page.getByText('Som 1 van 3')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Nakijken', exact: true })).toBeDisabled()

  // Een leeg of onzin-antwoord wordt niet goedgekeurd. Het stappenplan
  // komt pas als je het goede antwoord laat zien.
  await geefAntwoord(page, 'onzin')
  await expect(page.getByText('Goed!', { exact: true })).toBeHidden()
  await expect(page.getByText('Niet helemaal goed')).toBeVisible()

  // Al na de eerste nagekeken som (goed of fout) staat de deel-CTA er, niet
  // pas na alle drie.
  await expect(page.getByRole('button', { name: 'Stuur naar een klasgenoot' })).toBeVisible()

  await page.getByRole('button', { name: 'Laat het goede antwoord zien' }).click()
  await expect(page.getByText('Schrijf de macht naar voren')).toBeVisible()

  await page.getByRole('button', { name: 'Volgende som' }).click()
  await expect(page.getByText('Som 2 van 3')).toBeVisible()
  // Vanaf som 2 staat de deel-CTA er niet nogmaals.
  await expect(page.getByRole('button', { name: 'Stuur naar een klasgenoot' })).toBeHidden()
  await geefAntwoord(page, '3x^2')
  await expect(page.getByText('Goed!', { exact: true })).toBeVisible()
  await expect(page.getByText('Schrijf de macht naar voren')).toBeVisible()

  await page.getByRole('button', { name: 'Volgende som' }).click()
  await expect(page.getByText('Som 3 van 3')).toBeVisible()
  await geefAntwoord(page, '4x^3')
  await expect(page.getByText('Goed!', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Klaar' }).click()

  await expect(page.getByRole('heading', { name: 'Dat waren de 3 proefsommen' })).toBeVisible()
  await expect(
    page.getByText('Maak een gratis account om je voortgang te bewaren en verder te oefenen'),
  ).toBeVisible()

  await page.getByRole('link', { name: 'Account aanmaken' }).click()
  await expect(page).toHaveURL(/\/nl\/registreren\?van=proberen$/)
  await expect(page.locator('input[name="van"]')).toHaveValue('proberen')

  const { count: na, error: naFout } = await db
    .from('session_answers_new')
    .select('id', { count: 'exact', head: true })
  if (naFout) throw new Error(naFout.message)
  expect(na).toBe(voor)

  const namen = (await page.context().cookies()).map((cookie) => cookie.name)
  expect(namen.some((naam) => /proberen|analytics|gtag/i.test(naam))).toBe(false)
})

test('de oefenpagina blijft achter de inlog', async ({ page }) => {
  await page.goto('/nl/oefenen')
  await expect(page).toHaveURL(/\/nl\/inloggen/)
})

/**
 * AFG-665: een klik tussen het antwoordblok en de knoppenrij (de marge van
 * space-y-3) landde rechtstreeks op het <form>-element en deed niets — een
 * dode klik die de bezoeker als een kapotte pagina ervaart. Zo'n klik hoort
 * nu het antwoordveld te focussen.
 */
test('een klik in de marge van het antwoordformulier focust het antwoordveld', async ({
  page,
}) => {
  await page.goto('/nl/proberen?chapter=e2e&topic=e2e_beheersen&cluster=e2e_rij')
  await expect(page.getByText('Som 1 van 3')).toBeVisible()

  const label = page.locator('form label')
  const knoppenrij = page.getByRole('button', { name: 'Nakijken' }).locator('..')
  const labelBox = await label.boundingBox()
  const knoppenrijBox = await knoppenrij.boundingBox()
  if (!labelBox || !knoppenrijBox) throw new Error('kon de vorm van het formulier niet lezen')

  // Het midden van de marge tussen het antwoordblok en de knoppenrij: geen
  // enkel kind-element dekt dit stukje, dus dit landt op het formulier zelf.
  const x = labelBox.x + 20
  const y = (labelBox.y + labelBox.height + knoppenrijBox.y) / 2
  await page.mouse.click(x, y)

  await expect(page.getByPlaceholder('Typ je antwoord')).toBeFocused()
})

test('de voorbeeldpagina heeft dezelfde knop, met van=voorbeeld voor de bronmeting', async ({
  page,
}) => {
  await page.goto('/nl/voorbeeld/wortel-x')
  await page.getByRole('link', { name: 'Probeer 3 sommen' }).first().click()
  await expect(page).toHaveURL(
    /\/nl\/proberen\?chapter=h6&topic=h6_machten&cluster=wortelvorm&van=voorbeeld$/,
  )
  await expect(page).not.toHaveURL(/inloggen/)
  await expect(page.getByText(/Som 1 van /)).toBeVisible()
})

/**
 * Onderaan de pagina (na de uitwerking en de gerelateerde afgeleiden) moet
 * een leerling nog steeds in één oogopslag een echte hoofdknop zien, niet
 * alleen tekstlinks (AFG-717/AFG-721: de Controleur zag hier maar drie
 * gelijke tekstlinks en geen hoofdknop meer).
 */
test('de voorbeeldpagina heeft ook onderaan een duidelijke hoofdknop', async ({ page }) => {
  await page.goto('/nl/voorbeeld/wortel-x')
  const knoppen = page.getByRole('link', { name: 'Probeer 3 sommen' })
  await expect(knoppen).toHaveCount(2)
  await knoppen.last().scrollIntoViewIfNeeded()
  await expect(knoppen.last()).toBeVisible()
})

test('een uitlegvideo-pagina heeft een knop "Oefen dit nu", met van=uitlegvideo voor de bronmeting', async ({
  page,
}) => {
  await page.goto('/nl/uitleg-videos/machten-herschrijven')
  await page.getByRole('link', { name: 'Oefen dit nu' }).click()
  await expect(page).toHaveURL(
    /\/nl\/proberen\?chapter=h6&topic=h6_machten&cluster=negatieve_macht&van=uitlegvideo$/,
  )
  await expect(page).not.toHaveURL(/inloggen/)
  await expect(page.getByText(/Som 1 van /)).toBeVisible()
})

/**
 * AFG-1017: op de telefoon zit "Oefen dit nu" onder de video, buiten het
 * eerste scherm. Een plakkende balk onderaan houdt de knop bereikbaar
 * terwijl een leerling door de uitleg scrolt, en verdwijnt weer zodra de
 * echte knop terug in beeld komt (anders staan er twee tegelijk).
 */
test('op de telefoon blijft "Probeer 3 sommen" bereikbaar via een plakkende balk @telefoon', async ({
  page,
}) => {
  test.skip((page.viewportSize()?.width ?? 0) >= 700, 'Dit gaat over telefoonformaat.')

  await page.goto('/nl/uitleg-videos/machten-herschrijven')
  const stickyKnop = page.getByRole('link', { name: 'Probeer 3 sommen' })
  const primaireKnop = page.getByRole('link', { name: 'Oefen dit nu' })

  // De video staat bovenaan, dus "Oefen dit nu" is bij het laden nog niet in
  // beeld: de plakkende balk toont zich meteen.
  await expect(stickyKnop).toBeVisible()
  const box = await stickyKnop.boundingBox()
  expect(box?.height).toBeGreaterThanOrEqual(44)

  // Zodra de echte knop in beeld scrolt, verdwijnt de plakkende balk.
  await primaireKnop.scrollIntoViewIfNeeded()
  await expect(stickyKnop).toBeHidden()

  // Scrolt de echte knop weer uit beeld (terug naar boven, onder de video),
  // dan komt de balk terug. De pagina scrolt via <main> (overflow-y-auto),
  // niet via het window: zie (paginas)/layout.tsx.
  await page.locator('main').evaluate((el) => el.scrollTo(0, 0))
  await expect(stickyKnop).toBeVisible()
})

/**
 * AFG-1083: op de telefoon reserveerde de plakkende balk geen ruimte in het
 * scrollgebied. Helemaal onderaan scrollen schoof de voettekst er dus
 * achter, en "Privacyverklaring" was voor een deel niet meer klikbaar — een
 * klik op het midden van de link miste dat (de bovenste helft van de link
 * bleef vrij), dus de bounding boxes moeten elkaar helemaal niet raken.
 */
test('op de telefoon dekt de plakkende balk de voettekst niet af @telefoon', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) >= 700, 'Dit gaat over telefoonformaat.')

  for (const url of ['/nl/voorbeeld/wortel-x', '/nl/uitleg-videos/machten-herschrijven']) {
    await page.goto(url)
    // Scrol voorbij de eerste "Probeer 3 sommen"-knop, zoals bij een
    // leerling die geleidelijk naar beneden scrolt: de plakkende balk (en de
    // ruimte die hij reserveert) komt dan tot stand vóórdat je de bodem
    // bereikt.
    await page.locator('#probeer-knop-primair').evaluate((el) => {
      const main = el.closest('main')!
      main.scrollTo(0, main.scrollTop + el.getBoundingClientRect().height + 400)
    })

    const balk = page.locator('[data-meet="probeer-3-sommen-sticky"]')
    await expect(balk).toBeVisible()
    await page.locator('main').evaluate((el) => el.scrollTo(0, el.scrollHeight))

    const privacy = page.getByRole('link', { name: 'Privacyverklaring', exact: true })
    const balkBox = await balk.evaluate((el) => el.parentElement!.getBoundingClientRect().toJSON())
    const privacyBox = await privacy.boundingBox()
    if (!privacyBox) throw new Error('kon de voettekst-link niet meten')
    expect(privacyBox.y + privacyBox.height).toBeLessThanOrEqual(balkBox.y)

    await privacy.click()
    await expect(page).toHaveURL(/\/nl\/privacy$/)
  }
})

test('een theoriepagina heeft een knop "Oefen dit onderwerp", met van=theorie voor de bronmeting', async ({
  page,
}) => {
  await page.goto('/nl/theorie/kettingregel')
  await page.getByRole('link', { name: 'Oefen dit onderwerp' }).click()
  await expect(page).toHaveURL(/\/nl\/proberen\?chapter=h6&topic=h6_kettingregel&van=theorie$/)
  await expect(page).not.toHaveURL(/inloggen/)
  await expect(page.getByText(/Som 1 van /)).toBeVisible()
})
