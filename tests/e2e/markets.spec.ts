import { expect, test } from './app.ts'

test('shows each market and switches between them', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('note')).toContainText('Simulated data')
  await expect(page.getByRole('heading', { name: 'NIFTY 50', exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Top gainers' })).toBeVisible()
  // The heatmap loads separately
  await expect(page.locator('canvas').first()).toBeVisible()

  const search = page.getByRole('combobox', { name: 'Search' })
  await expect(search).toHaveAttribute('placeholder', 'Search, e.g. TCS or NIFTY 50')
  await page.getByRole('radio', { name: 'US', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'S&P 500', exact: true })).toBeVisible()
  await expect(search).toHaveAttribute('placeholder', 'Search, e.g. AAPL or S&P 500')
  await expect(page.getByRole('heading', { name: 'NIFTY 50', exact: true })).toHaveCount(0)

  await page.reload()
  await expect(page.getByRole('heading', { name: 'S&P 500', exact: true })).toBeVisible()
})

test('sums up the past year', async ({ page }) => {
  await page.goto('/')
  // A year of prices for every stock takes over 5 seconds on a slow machine, such as GitHub's
  await expect(page.getByRole('region', { name: 'Near the 52-week high' })).toBeVisible({
    timeout: 15_000,
  })
  await expect(page.getByRole('region', { name: 'Near the 52-week low' })).toBeVisible()

  const sectors = page.getByRole('region', { name: 'How sectors have done' })
  // The heading, all stocks together, and ten sectors
  await expect(sectors.getByRole('row')).toHaveCount(12)
  await sectors.getByRole('button', { name: 'Year' }).click()
  await expect(sectors.getByRole('columnheader', { name: 'Year' })).toHaveAttribute(
    'aria-sort',
    'descending',
  )
})

test('lists sample news that opens a lesson', async ({ page, context }) => {
  // It starts paused for people who prefer less motion, as the other tests do
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const news = page.getByRole('region', { name: 'Market news' })
  await expect(news.getByRole('listitem')).toHaveCount(5)
  await expect(news.getByRole('listitem').filter({ hasText: 'Sample' })).toHaveCount(5)

  // The first story follows right after the last one
  const gap = await news.getByRole('list').evaluate((list) => {
    const last = list.lastElementChild!.getBoundingClientRect()
    return list.nextElementSibling!.firstElementChild!.getBoundingClientRect().left - last.right
  })
  expect(gap).toBeCloseTo(0, 0)

  // Moves until it is paused
  const position = async () => (await news.getByRole('listitem').first().boundingBox())!.x
  const start = await position()
  await expect.poll(position).toBeLessThan(start - 10)
  await news.getByRole('button', { name: 'Pause the news' }).click()
  const paused = await position()
  await page.waitForTimeout(300)
  expect(await position()).toBe(paused)

  const opened = context.waitForEvent('page')
  await news.getByRole('listitem').first().getByRole('link').first().click()
  const lesson = await opened
  await expect(lesson).toHaveURL(/\/learn#[a-z-]+$/)
  await expect(lesson.locator(new URL(lesson.url()).hash)).toBeInViewport()
})

test('plays the story of the day', async ({ page }) => {
  await page.goto('/')
  const story = page.getByRole('region', { name: 'Day Story' })
  await expect(story.getByRole('link')).toHaveCount(30)
  await story.getByRole('link', { name: /^Reliance/ }).hover()
  await expect(page.getByText('The other bright bubbles are also in Energy.')).toBeVisible()
  const time = story.getByRole('slider', { name: 'Time of day' })
  const latest = await time.inputValue()

  /** Transform of each bubble, as "translate(x, y)" */
  const heights = () =>
    story
      .getByRole('listitem')
      .filter({ has: page.locator('a') })
      .evaluateAll((all) => all.map((item) => /, (.*)px\)/.exec(item.style.transform)?.[1]))
  const before = await heights()
  expect(before).toHaveLength(30)

  await story.getByRole('button', { name: 'Play the day' }).click()
  await expect(time).not.toHaveValue(latest)
  await expect(time).not.toHaveValue('0')
  // Only sideways
  expect(await heights()).toEqual(before)
  await story.getByRole('button', { name: 'Pause' }).click()

  await story.getByRole('button', { name: 'Back to latest' }).click()
  await expect(time).toHaveValue(latest)
})

test('search tells indices from stocks and opens the page of an index', async ({ page }) => {
  await page.goto('/stocks/NSE:TCS')
  const search = page.getByRole('combobox', { name: 'Search' })
  await search.fill('apple')
  await expect(page.getByRole('option', { name: 'Apple Stock NASDAQ:AAPL' })).toBeVisible()
  await search.fill('sp500')
  await expect(page.getByRole('option', { name: 'S&P 500 Index SP:SPX' })).toBeVisible()

  await search.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'S&P 500' })).toBeVisible()
  // The page belongs to its own market
  await expect(page.getByRole('radio', { name: 'US', exact: true })).toBeChecked()

  // Comparisons take stocks only
  await page.goto('/compare')
  await page.getByRole('combobox', { name: 'Add a stock' }).fill('nifty')
  await expect(page.getByText('No stock matches “nifty”')).toBeVisible()
})

test('goes from an index to what moved it and its companies', async ({ page }) => {
  await page.clock.install({ time: '2026-12-23T12:06:00+05:30' })
  await page.goto('/')
  await page
    .getByRole('region', { name: 'Indices' })
    .getByRole('link', { name: 'NIFTY 50' })
    .click()
  await expect(page.getByRole('heading', { level: 1, name: 'NIFTY 50' })).toBeVisible()

  // A level isn't money, and nobody trades or buys an index itself
  const quote = page.getByRole('region', { name: 'Quote', exact: true })
  await expect(quote.getByText(/^2\d,\d{3}\.\d\d$/).first()).toBeVisible()
  await expect(quote).not.toContainText('₹')
  const chart = page.getByRole('region', { name: 'Index chart' })
  await expect(chart.locator('canvas').first()).toBeVisible()
  await expect(chart).not.toContainText('Volume')
  await expect(page.getByRole('region', { name: 'Buy zone' })).toHaveCount(0)

  // The parts add up to the move of the index
  const move = page.getByRole('region', { name: 'What moved it today' })
  const points = async (name: string) => {
    const row = move.locator('dl > div').filter({ hasText: name })
    return Number((await row.locator('dd').innerText()).replace('−', '-').replace(/[+,]/g, ''))
  }
  await expect(move).toContainText('21 companies not covered')
  const companies = page.getByRole('table', { name: 'Companies in the NIFTY 50' })
  await expect(companies.getByRole('row')).toHaveCount(30)
  const cells = await companies.locator('tbody td:last-child').allInnerTexts()
  const covered = cells.reduce(
    (sum, text) => sum + Number(text.replace('−', '-').replace(/[+,]/g, '')),
    0,
  )
  expect(covered + (await points('not covered'))).toBeCloseTo(await points('NIFTY 50 today'), 0)

  await expect(page.getByRole('region', { name: 'Main companies' })).toContainText(
    'Tickwise covers 29 of the 50 companies',
  )
  await companies.getByRole('button', { name: 'Company' }).click()
  await expect(companies.getByRole('row').nth(1)).toContainText('Adani Ports')
  await companies.getByRole('link', { name: /^HDFC Bank/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'HDFC Bank' })).toBeVisible()
})
