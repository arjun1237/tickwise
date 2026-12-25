import { chart, expect, expectChart, price, simulate, test } from './app.ts'

test('finds a stock by keyboard and shows its live price, chart and fundamentals', async ({
  page,
}) => {
  // Prices move even while the market is closed
  await simulate(page, { clock: 'replay' })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'NIFTY 50', exact: true })).toBeVisible()
  await page.keyboard.press('/')
  await page.keyboard.type('infosys')
  await expect(page.getByRole('option', { name: /Infosys/ })).toBeVisible()
  await page.keyboard.press('Enter')

  await expect(page).toHaveURL(/\/stocks\/NSE:INFY$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Infosys' })).toBeVisible()
  await expectChart(page, '1D')
  await expect(page.getByRole('region', { name: 'Fundamentals' })).toContainText('P/E ratio')
  const dividends = page.getByRole('region', { name: 'Dividends' })
  await expect(dividends).toContainText(/FY26: ₹[\d.]+/)
  await expect(dividends.getByRole('row', { name: /\d{4} ₹[\d.]+/ })).toHaveCount(4)

  const before = await price(page).innerText()
  await expect(price(page)).not.toHaveText(before, { timeout: 15_000 })
})

test('Horizon Lens changes the page and remembers each chart', async ({ page }) => {
  await page.goto('/stocks/NASDAQ:AAPL')
  const horizon = page.getByRole('region', { name: 'Horizon Lens' })
  const ratios = page
    .getByRole('region', { name: 'Fundamentals' })
    .getByText('P/E ratio', { exact: true })
  await expectChart(page, '1D')
  await expect(ratios).toBeVisible()

  const stronger = page.getByRole('region', { name: 'Similar companies' })
  await expect(stronger).toContainText(/better on \d of \d|None of the \d+ similar companies/)
  await expect(stronger).toContainText(/ROE\s*\d(st|nd|rd|th) of \d/)

  await horizon.getByRole('radio', { name: 'Day' }).click()
  await expectChart(page, '5m')
  await expect(ratios).toHaveCount(0)
  await expect(stronger).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Buy zone · Day' })).toContainText('Not advice')
  await chart(page).getByRole('radio', { name: '15m' }).click()
  await expectChart(page, '15m')

  await horizon.getByRole('radio', { name: 'Year' }).click()
  await expectChart(page, '1W')
  await expect(page.getByRole('region', { name: 'Buy zone · Year' })).toContainText(
    /Close is(n't)? above EMA 50/,
  )
  await expect(ratios).toBeVisible()

  await horizon.getByRole('radio', { name: 'Day' }).click()
  await expectChart(page, '15m')
  await page.reload()
  await expectChart(page, '15m')

  await horizon.getByRole('button', { name: 'Reset chart' }).click()
  await expectChart(page, '5m')
})

test('shows the price since each story and links to real news', async ({ page }) => {
  await page.goto('/stocks/NSE:M&M')
  const banner = page.getByRole('region', { name: 'Stock news headlines' })
  await expect(banner.getByRole('listitem')).toHaveCount(5)
  await expect(banner.getByRole('listitem').first()).toContainText('Mahindra')
  const news = page.getByRole('region', { name: 'Stock news', exact: true })
  await expect(news.getByRole('listitem')).toHaveCount(5)
  await expect(news.getByText(/^Price since: [+−]?[\d.]+%$/).first()).toBeVisible()
  await expect(news.getByRole('link', { name: /Official filings at NSE/ })).toHaveAttribute(
    'href',
    /symbol=M%26M$/,
  )
  await expect(news).not.toBeInViewport()
  // It works every time, not only once
  for (let click = 1; click <= 2; click++) {
    await banner.getByRole('button', { name: 'All news' }).click()
    await expect(news).toBeInViewport()
    await page.evaluate('window.scrollTo(0, 0)')
    await expect(news).not.toBeInViewport()
  }
})

test('the signal receipt judges the buy zones and lists every trade', async ({ page }) => {
  await page.goto('/stocks/NSE:RELIANCE')
  const receipt = page.getByRole('region', { name: 'Signal receipt · Month' })
  await expect(receipt).toContainText(/\d+ of \d+ won, so probably between/)
  await expect(receipt).toContainText(/(than|as) buying at any time/)
  const button = receipt.getByRole('button', { name: /^Show all \d+ trades$/ })
  const count = Number((await button.innerText()).match(/\d+/)![0])
  await button.click()
  // One more for the heading
  await expect(receipt.getByRole('row')).toHaveCount(count + 1)

  // Too few trades for a win rate, so the whole market is tested
  const horizon = page.getByRole('region', { name: 'Horizon Lens' })
  await horizon.getByRole('radio', { name: 'Year' }).click()
  const year = page.getByRole('region', { name: 'Signal receipt · Year' })
  await expect(year).toContainText('Too few trades to judge')
  await expect(year).toContainText(/on \d+ of 30 stocks/, { timeout: 30_000 })
})

test('the risk check uses the amounts of the user and keeps them', async ({ page }) => {
  await page.goto('/stocks/NSE:RELIANCE')
  await expect(page.getByRole('region', { name: 'In plain words' })).toContainText(
    /Price .* EMA 20/,
  )
  await expect(page.getByRole('region', { name: 'FOMO check · Month' })).toContainText(
    /% of the time/,
  )

  const risk = page.getByRole('region', { name: 'Risk reality check · Month' })
  const amount = risk.getByLabel('Amount to invest')
  const limit = risk.getByLabel('Most I can accept to lose')
  await amount.fill('200000')
  await limit.fill('100')
  await expect(risk).toContainText('would pass your limit')
  await limit.fill('200000')
  await expect(risk).toContainText('stays within your limit')
  await limit.fill('lots')
  await expect(risk).toContainText('Enter a number above 0')
  await expect(risk).toContainText('Enter both amounts')

  await page.reload()
  await expect(amount).toHaveValue('2,00,000')
  await expect(limit).toHaveValue('')
})

test('a failed section leaves the others alone and can be retried', async ({ page, errors }) => {
  await simulate(page, { failureRate: 1, only: 'fundamentals' })
  await page.goto('/stocks/NSE:RELIANCE')
  const fundamentals = page.getByRole('region', { name: 'Fundamentals' })
  await expect(fundamentals.getByRole('alert')).toBeVisible({ timeout: 15_000 })
  await expect(price(page)).toBeVisible()
  await expectChart(page, '1D')

  await page.evaluate('simulation.reset()')
  await fundamentals.getByRole('button', { name: 'Try again' }).click()
  await expect(fundamentals).toContainText('P/E ratio')
  errors.length = 0 // The failure was on purpose
})
