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
  await expect(page.getByText("You aren't watching anything yet")).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(row).toContainText('Steady profits')

  await row.getByRole('button', { name: /Remove from watchlist/ }).click()
  await expect(page.getByText("You aren't watching anything yet")).toBeVisible()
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

test('sets an alert and starts a thesis over the list', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await page.goto('/watchlist')
  await page.getByRole('button', { name: '+ Reliance Industries' }).click()
  const row = page.getByRole('row', { name: /NSE:RELIANCE/ })
  const form = page.getByRole('dialog')

  await row.getByRole('link', { name: 'Set alert: Reliance Industries' }).click()
  await expect(form).toHaveAccessibleName('New alert for Reliance Industries')
  await form.getByRole('button', { name: '−5%' }).click()
  await form.getByRole('button', { name: 'Set alert' }).click()
  await expect(form).toHaveCount(0)
  const alerts = row.getByRole('link', { name: '1 alert: Reliance Industries' })
  await expect(alerts).toBeFocused()

  // The same modal edits an alert that waits, and Back returns to the list
  await alerts.click()
  await form.getByRole('button', { name: /^Edit the alert/ }).click()
  await expect(form).toHaveAccessibleName('Edit alert for Reliance Industries')
  await expect(form.getByRole('textbox', { name: /^When the price reaches/ })).toHaveValue(/^\d+$/)
  await page.goBack()
  await expect(form).toHaveCount(0)
  await expect(page).toHaveURL(/\/watchlist$/)

  await row.getByRole('link', { name: 'Start a thesis: Reliance Industries' }).click()
  await form.getByRole('button', { name: 'Steady business' }).click()
  await form.getByRole('button', { name: 'Save thesis' }).click()
  await expect(form).toHaveCount(0)
  await expect(page).toHaveURL(/\/watchlist$/)
  await expect(row.getByRole('link', { name: /thesis: Reliance|^Thesis: /i })).toBeFocused()
  const overflow = await page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement
    return scrollWidth - clientWidth
  })
  expect(overflow).toBeLessThanOrEqual(0)
})

test('keeps ETFs and indices apart from stocks, with alerts and a thesis', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  const add = page.getByRole('button', { name: 'Add to watchlist', exact: true })
  const remove = page.getByRole('button', { name: 'Remove from watchlist', exact: true })
  const form = page.getByRole('dialog')
  for (const path of ['/stocks/NSE:TCS', '/etfs/NSE:GOLDBEES', '/indices/NSE:NIFTY']) {
    await page.goto(path)
    await add.click()
    await expect(remove).toBeVisible()
  }

  // An index has a level and no currency, and nobody can own it
  await expect(page.getByRole('link', { name: 'Start a thesis' })).toHaveCount(0)
  await expect(page.getByRole('main').getByRole('button', { name: 'More' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Set alert' }).click()
  await expect(form.getByRole('textbox', { name: /^When the level reaches/ })).toBeVisible()
  await expect(form).toContainText(/NSE:NIFTY[\d,.]+ [+−]?[\d.]+% today · Index/)
  await form.getByRole('button', { name: '−5%' }).click()
  await form.getByRole('button', { name: 'Set alert' }).click()
  await expect(form).toHaveCount(0)

  await page.goto('/watchlist')
  await expect(page.getByRole('table', { name: 'Stocks' }).getByRole('row')).toHaveCount(2)
  const index = page.getByRole('table', { name: 'Indices' }).getByRole('row', { name: /NIFTY/ })
  await expect(index).not.toContainText('₹')
  await expect(index.getByRole('link', { name: '1 alert: NIFTY 50' })).toBeVisible()
  await expect(index.getByRole('link', { name: /thesis/i })).toHaveCount(0)

  // A fund has no accounts, so only conditions about the price are offered
  const etf = page.getByRole('table', { name: 'ETFs' }).getByRole('row', { name: /GOLDBEES/ })
  await etf.getByRole('link', { name: /^Start a thesis/ }).click()
  await expect(form.getByRole('button', { name: 'Fall from its high' })).toBeVisible()
  await expect(form).toContainText(/NSE:GOLDBEES₹[\d,.]+ [+−]?[\d.]+% today · ETF/)
  await expect(form.getByRole('button', { name: 'ROE' })).toHaveCount(0)
  await expect(form.getByRole('button', { name: 'Steady business' })).toHaveCount(0)
  await form.getByRole('button', { name: 'Rising price' }).click()
  await form.getByRole('button', { name: 'Save thesis' }).click()
  await expect(form).toHaveCount(0)

  await page.goto('/theses')
  const thesis = page.getByRole('article', { name: 'Thesis on NSE:GOLDBEES' })
  await expect(thesis).toContainText(/₹[\d,.]+ [+−]?[\d.]+% today · ETF/)
  await expect(thesis).toContainText('Price stays above its 200-day average')
  await page.goto('/alerts')
  const waiting = page.getByRole('region', { name: 'Waiting' })
  await expect(waiting).toContainText(/Falls to [\d,]+\.00/)
  await waiting.getByRole('link', { name: 'NIFTY 50' }).click()
  await expect(page).toHaveURL(/\/indices\/NSE:NIFTY$/)
})
