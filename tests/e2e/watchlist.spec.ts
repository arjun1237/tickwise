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

  // A reason stays, also when the stock is removed by mistake
  await row.getByRole('button', { name: /^Why are you watching/ }).click()
  await page.getByRole('textbox', { name: /^Why you watch/ }).fill('Steady profits')
  await page.keyboard.press('Enter')
  await expect(row).toContainText('Steady profits')
  await row.getByRole('button', { name: /Remove from watchlist/ }).click()
  await expect(page.getByText("You aren't watching any stocks yet")).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(row).toContainText('Steady profits')

  await row.getByRole('button', { name: /Remove from watchlist/ }).click()
  await expect(page.getByText("You aren't watching any stocks yet")).toBeVisible()
})

test('tells what changed since the last visit', async ({ page }) => {
  await page.goto('/watchlist')
  await page.getByRole('button', { name: '+ Reliance Industries' }).click()
  const changes = page.getByRole('group', { name: 'Since you last looked' })
  await expect(changes).toContainText('Come back later')

  // As if the last visit was three days ago, at half the price
  await page.goto('/about')
  await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('tickwise-visits')!) as {
      state: {
        visits: { IN: { latest: { at: number; stocks: Record<string, { price: number }> } } }
      }
    }
    const { latest } = saved.state.visits.IN
    latest.at -= 3 * 86_400_000
    latest.stocks['NSE:RELIANCE'].price /= 2
    localStorage.setItem('tickwise-visits', JSON.stringify(saved))
  })
  await page.goto('/watchlist')
  await expect(changes).toContainText(/Reliance Industries \+100\.0%: far more than usual/)
})
