import { expect, test } from './app.ts'

test('shows each market and switches between them', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('note')).toContainText('Simulated data')
  await expect(page.getByRole('heading', { name: 'NIFTY 50' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Top gainers' })).toBeVisible()
  // The heatmap loads separately
  await expect(page.locator('canvas').first()).toBeVisible()

  await page.getByRole('radio', { name: 'US', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'S&P 500' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'NIFTY 50' })).toHaveCount(0)

  await page.reload()
  await expect(page.getByRole('heading', { name: 'S&P 500' })).toBeVisible()
})
