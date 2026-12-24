import { expect, test } from './app.ts'

test('keeps a stock on the watchlist after a reload, until it is removed', async ({ page }) => {
  await page.goto('/stocks/NSE:TCS')
  await page.getByRole('button', { name: 'Add to watchlist' }).click()
  await expect(page.getByRole('button', { name: 'Remove from watchlist' })).toBeVisible()

  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Watchlist' })
    .click()
  const row = page.getByRole('row', { name: /NSE:TCS/ })
  await expect(row).toContainText('₹')
  await page.reload()
  await expect(row).toContainText('₹')

  await row.getByRole('button', { name: /Remove from watchlist/ }).click()
  await expect(page.getByText("You aren't watching any stocks yet")).toBeVisible()
})
