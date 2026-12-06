import { expect, test } from '@playwright/test'

import { logIn } from './leerling'

/**
 * Zonder skip-link moet een toetsenbord- of schermlezergebruiker op elke
 * pagina eerst door het hele menu tabben voordat hij bij de inhoud is
 * (WCAG 2.4.1 "Bypass Blocks", AFG-1099). De eerste Tab-druk moet nu een
 * "Naar de inhoud"-link tonen die naar de hoofdinhoud springt.
 */
test('de eerste Tab-druk toont een skip-link die naar de inhoud springt (publieke pagina)', async ({
  page,
}) => {
  await page.goto('/nl')

  const skipLink = page.getByRole('link', { name: 'Naar de inhoud' })
  await expect(skipLink).not.toBeVisible()

  await page.keyboard.press('Tab')
  await expect(skipLink).toBeFocused()
  await expect(skipLink).toBeVisible()

  await page.keyboard.press('Enter')
  await expect(page.locator('main#main')).toBeFocused()
})

test('de skip-link staat ook vóór het menu als je bent ingelogd', async ({ page }) => {
  await logIn(page)
  await page.goto('/nl/theorie')

  const skipLink = page.getByRole('link', { name: 'Naar de inhoud' })
  await expect(skipLink).not.toBeVisible()

  await page.keyboard.press('Tab')
  await expect(skipLink).toBeFocused()
  await expect(skipLink).toBeVisible()

  await page.keyboard.press('Enter')
  await expect(page.locator('main#main')).toBeFocused()
})
