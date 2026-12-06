import { expect, test, type Locator } from '@playwright/test'

import { logIn } from './leerling'

/**
 * Zonder skip-link moet een toetsenbord- of schermlezergebruiker op elke
 * pagina eerst door het hele menu tabben voordat hij bij de inhoud is
 * (WCAG 2.4.1 "Bypass Blocks", AFG-1099). De eerste Tab-druk moet nu een
 * "Naar de inhoud"-link tonen die naar de hoofdinhoud springt.
 *
 * De link gebruikt het gebruikelijke `sr-only`-patroon: een vak van 1×1
 * pixel buiten beeld. Playwright's `toBeVisible()` telt zo'n vak toch als
 * zichtbaar (niet-leeg en niet `display: none`), dus de af- en aanwezigheid
 * controleren we via de afmetingen in plaats van die matcher.
 */
async function breedte(link: Locator): Promise<number> {
  return (await link.boundingBox())?.width ?? 0
}

test('de eerste Tab-druk toont een skip-link die naar de inhoud springt (publieke pagina)', async ({
  page,
}) => {
  await page.goto('/nl')

  const skipLink = page.getByRole('link', { name: 'Naar de inhoud' })
  expect(await breedte(skipLink)).toBeLessThan(2)

  await page.keyboard.press('Tab')
  await expect(skipLink).toBeFocused()
  expect(await breedte(skipLink)).toBeGreaterThan(50)

  await page.keyboard.press('Enter')
  await expect(page.locator('main#main')).toBeFocused()
})

test('de skip-link staat ook vóór het menu als je bent ingelogd', async ({ page }) => {
  await logIn(page)
  await page.goto('/nl/theorie')

  const skipLink = page.getByRole('link', { name: 'Naar de inhoud' })
  expect(await breedte(skipLink)).toBeLessThan(2)

  await page.keyboard.press('Tab')
  await expect(skipLink).toBeFocused()
  expect(await breedte(skipLink)).toBeGreaterThan(50)

  await page.keyboard.press('Enter')
  await expect(page.locator('main#main')).toBeFocused()
})
