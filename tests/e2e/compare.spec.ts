import { expect, openMore, test } from './app.ts'

test('compares stocks of one market and can be shared as a link', async ({ page, context }) => {
  await page.goto('/stocks/NSE:TCS')
  await openMore(page)
  await page.getByRole('dialog').getByRole('link', { name: 'Compare', exact: true }).click()
  await expect(page).toHaveURL(/\/compare\?stocks=NSE:TCS$/)

  // One from the suggestions and one from the search box
  await page.getByRole('button', { name: 'Add Infosys' }).click()
  const add = page.getByRole('combobox', { name: 'Add a stock' })
  await add.fill('accenture')
  await expect(page.getByText('No stock matches')).toBeVisible() // It is in the US
  await add.fill('wipro')
  await expect(page.getByRole('option', { name: /Wipro/ })).toBeVisible()
  await add.press('Enter')
  await expect(page).toHaveURL(/stocks=NSE:TCS,NSE:INFY,NSE:WIPRO$/)

  const performance = page.getByRole('region', { name: 'Performance' })
  await performance.getByRole('radio', { name: '5Y' }).click()
  await expect(performance.locator('canvas').first()).toBeVisible()
  await expect(performance.getByRole('row', { name: /^WIPRO [+−][\d.]+% −[\d.]+%/ })).toBeVisible()

  // Dividends only ever add to the change in price
  // Not `check()`, which wants the change at once: the choice goes through the address
  await performance.getByRole('checkbox', { name: 'Include dividends' }).click()
  await expect(
    performance.getByRole('row', { name: /^WIPRO .* of which dividends \+[\d.]+ pts/ }),
  ).toBeVisible()
  await expect(page).toHaveURL(/&range=5Y&dividends=true$/)

  // The same comparison for someone else who opens the copied link
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.getByRole('button', { name: 'Share', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Link copied' })).toBeAttached()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toBe(page.url())
  const other = await context.newPage()
  await other.goto(link)
  await expect(other.getByRole('radio', { name: '5Y' })).toBeChecked()
  await expect(other.getByRole('checkbox', { name: 'Include dividends' })).toBeChecked()
  const figures = other.getByRole('region', { name: 'Side by side', exact: true })
  await expect(figures.getByRole('columnheader')).toHaveCount(4)
  await expect(figures.getByRole('row', { name: /P\/E ratio/ })).toContainText('Strongest')
  await expect(other.getByRole('region', { name: 'Price against the sector' })).toContainText(
    /Costs (\d+% (more|less) than|about the same as) its sector/,
  )

  // The battle starts with the first two, and the address keeps another choice
  const battle = page.getByRole('region', { name: 'Battle', exact: true })
  await expect(battle.getByRole('rowheader')).toHaveCount(6)
  await battle.getByRole('combobox', { name: /^Second/ }).click()
  await page.getByRole('option', { name: /^WIPRO/ }).click()
  await expect(page).toHaveURL(/battle=NSE:TCS,NSE:WIPRO/)
  await expect(battle.getByRole('img', { name: /TCS \d+%, WIPRO \d+%/ })).toBeVisible()

  // A battle without one of its stocks goes back to the first two
  await page.getByRole('button', { name: /^Remove Tata/ }).click()
  await expect(page).toHaveURL(/stocks=NSE:INFY,NSE:WIPRO&range=5Y&dividends=true$/)
  await expect(performance.getByRole('rowheader')).toHaveCount(2)
})

test('leaves out stocks of another market and follows the market switch', async ({ page }) => {
  await page.goto('/compare?stocks=NASDAQ:AAPL,NSE:TCS,NASDAQ:MSFT')
  await expect(page.getByRole('status').filter({ hasText: 'so NSE:TCS is left out' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Remove/ })).toHaveCount(2)
  const markets = page.getByRole('banner')
  await expect(markets.getByRole('radio', { name: 'US', exact: true })).toBeChecked()

  await markets.getByRole('radio', { name: 'India' }).click()
  await expect(page).toHaveURL(/\/compare$/)
  await page.getByRole('button', { name: 'IT services' }).click()
  await expect(page.getByRole('button', { name: /^Remove/ })).toHaveCount(3)
})

test('goes from an index to its ETFs and compares them', async ({ page }) => {
  await page.goto('/indices/SP:SPX')
  const etfs = page.getByRole('region', { name: 'ETFs that follow it' })
  await expect(etfs.getByRole('rowheader')).toHaveText([/^Vanguard/, /^State Street/])
  await etfs.getByRole('link', { name: 'Compare these ETFs' }).click()
  await expect(page).toHaveURL(/\/compare\?stocks=NYSE:VOO,NYSE:SPY$/)

  const costs = page.getByRole('region', { name: 'Costs and contents', exact: true })
  await expect(costs.getByRole('row', { name: /^Yearly fee/ })).toContainText('Lowest: 0.03%')
  const overlap = page.getByRole('region', { name: 'Overlap', exact: true })
  await expect(overlap).toContainText('Practically the same')
  // What only makes sense for a company
  await expect(page.getByRole('region', { name: 'Battle' })).toHaveCount(0)
  await expect(page.getByRole('checkbox', { name: 'Include dividends' })).toHaveCount(0)

  // Only ETFs of this market can join
  const add = page.getByRole('combobox', { name: 'Add an ETF' })
  await add.fill('apple')
  await expect(page.getByText('No ETF matches')).toBeVisible()
  await add.fill('qqq')
  await expect(page.getByRole('option', { name: /QQQ/ })).toBeVisible()
  await add.press('Enter')
  await overlap.getByRole('button', { name: /^SPY and QQQ/ }).click()
  await expect(page).toHaveURL(/battle=NYSE:SPY,NASDAQ:QQQ$/)
  await expect(overlap).toContainText(/At least [\d.]+% is the same/)
  await expect(overlap.getByRole('row', { name: /^Microsoft/ })).toBeVisible()
})

test('never mixes stocks and ETFs', async ({ page }) => {
  await page.goto('/compare?stocks=NSE:GOLDBEES,NSE:TCS,NSE:NIFTYBEES')
  await expect(page.getByRole('status').filter({ hasText: 'so NSE:TCS is left out' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Overlap', exact: true })).toContainText(
    'Nothing in common',
  )
})

test('goes from the Screener to REITs and InvITs, with and without payouts', async ({ page }) => {
  // Knowledge Realty has made only three payouts by then
  await page.clock.install({ time: '2026-06-15T20:00:00+05:30' })
  await page.goto('/screener?market=IN&type=trust&owns=powerLines')
  await page.getByRole('link', { name: 'Compare these' }).click()
  await expect(page).toHaveURL(/\/compare\?stocks=NSE:(PGINVIT,NSE:INDIGRID|INDIGRID,NSE:PGINVIT)$/)

  // A REIT can join InvITs, but a stock can't
  const add = page.getByRole('combobox', { name: 'Add a REIT or an InvIT' })
  await add.fill('infosys')
  await expect(page.getByText('No trust matches')).toBeVisible()
  await add.fill('knowledge')
  await expect(page.getByRole('option', { name: /Knowledge Realty/ })).toBeVisible()
  await add.press('Enter')

  // Payouts count from the start, with the price alone beside them
  const performance = page.getByRole('region', { name: 'Performance' })
  const payouts = performance.getByRole('checkbox', { name: 'Include payouts' })
  await expect(payouts).toBeChecked()
  await performance.getByRole('radio', { name: '3Y' }).click()
  await expect(
    performance.getByRole('row', { name: /^KRT REIT [+−][\d.]+% by price only [+−][\d.]+%/ }),
  ).toBeVisible()
  await expect(performance.getByRole('row', { name: /^PGINVIT InvIT/ })).toBeVisible()
  await expect(performance).toContainText('Knowledge Realty Trust (REIT) has paid out since')
  await payouts.click()
  await expect(page).toHaveURL(/&range=3Y&dividends=false$/)
  await expect(performance.getByRole('columnheader', { name: 'Price only' })).toBeVisible()
  await payouts.click()
  await expect(page).toHaveURL(/&range=3Y$/)

  // No yield with less than a year of payouts, but what they were made of is known
  const figures = page.getByRole('region', { name: 'Payouts side by side' })
  await expect(figures.getByRole('row', { name: /^Payout yield/ })).toContainText('Not a full year')
  await expect(figures.getByRole('row', { name: /^Payouts in a year/ })).toContainText('3 of 4')
  await expect(figures.getByRole('row', { name: /^Your own money/ }).getByRole('cell')).toHaveText([
    /%$/,
    /%$/,
    /%$/,
  ])
  // What only makes sense for a company or an ETF
  await expect(page.getByRole('region', { name: /^(Battle|Overlap)$/ })).toHaveCount(0)
})

test('compares US REITs by the year whose split is known, and leaves out an ETF', async ({
  page,
}) => {
  await page.clock.install({ time: '2026-06-15T20:00:00+05:30' })
  await page.goto('/compare?stocks=NYSE:O,NYSE:VOO,NYSE:PLD')
  await expect(
    page.getByRole('status').filter({ hasText: 'so NYSE:VOO is left out' }),
  ).toBeVisible()
  const figures = page.getByRole('region', { name: 'Payouts side by side' })
  await expect(figures.getByRole('row', { name: /^Split is from/ }).getByRole('cell')).toHaveText([
    '2025',
    '2025',
  ])
})
