import { expect, test } from './app.ts'

test('keeps a stock on the watchlist after a reload, until it is removed', async ({ page }) => {
  await page.goto('/stocks/NSE:TCS')
  // Exact, as similar companies on the page have a star too
  await page.getByRole('button', { name: 'Add to watchlist', exact: true }).click()
  await expect(
    page.getByRole('button', { name: 'Remove from watchlist', exact: true }),
  ).toBeVisible()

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
