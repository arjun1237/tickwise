import { expect, expectChart, test } from './app.ts'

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
  // The old market stays until the new one is there, so the page has to say that it is loading
  const loading = page.getByText('Loading United States…')
  await expect(loading).toBeVisible()
  await expect(page.getByRole('heading', { name: 'S&P 500', exact: true })).toBeVisible()
  await expect(search).toHaveAttribute('placeholder', 'Search, e.g. AAPL or S&P 500')
  await expect(page.getByRole('heading', { name: 'NIFTY 50', exact: true })).toHaveCount(0)
  await expect(loading).toHaveCount(0)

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
  // Its copy is only there once the list has been measured
  await expect(news.locator('ul')).not.toHaveCount(1)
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
  // The top ones of the market before anything is typed, and Enter doesn't pick one by itself
  await search.click()
  const companies = page.getByRole('group', { name: 'Largest Indian companies by market value' })
  await expect(companies.getByRole('option')).toHaveCount(2)
  await search.press('Enter')
  await expect(companies).toBeVisible()
  await expect(page).toHaveURL(/\/stocks\/NSE:TCS$/)

  await search.fill('apple')
  await expect(page.getByRole('option', { name: 'Apple Stock NASDAQ:AAPL' })).toBeVisible()
  await search.fill('sp500')
  await expect(page.getByRole('option', { name: 'S&P 500 Index SP:SPX' })).toBeVisible()

  await search.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'S&P 500' })).toBeVisible()
  // The page belongs to its own market
  await expect(page.getByRole('radio', { name: 'US', exact: true })).toBeChecked()

  // Comparisons take stocks and ETFs only
  await page.goto('/compare')
  await page.getByRole('combobox', { name: 'Add a stock' }).fill('nifty')
  // Its ETFs can be compared, the index itself can't
  await expect(page.getByRole('option', { name: /NIFTYBEES/ })).toBeVisible()
  await expect(page.getByRole('option', { name: /NSE:NIFTY$/ })).toHaveCount(0)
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
  // Three stories about the index itself, two about companies, with their links
  const news = page.getByRole('region', { name: 'Index news', exact: true })
  await expect(news.getByRole('listitem')).toHaveCount(5)
  await expect(news.getByText(/^Index since: [+−]?[\d.]+%$/).first()).toBeVisible()
  await expect(news.locator('a[href^="/stocks/"]')).toHaveCount(2)
  await expect(news.getByRole('link', { name: /filings/ })).toHaveCount(0)
  // The moving line has the same stories
  const banner = page.getByRole('region', { name: 'Index news headlines' })
  await expect(banner.getByRole('listitem')).toHaveCount(5)
  await banner.getByRole('button', { name: 'All news' }).click()
  await expect(news).toBeInViewport()

  await companies.getByRole('button', { name: 'Company' }).click()
  await expect(companies.getByRole('row').nth(1)).toContainText('Adani Ports')
  await companies.getByRole('link', { name: /^HDFC Bank/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'HDFC Bank' })).toBeVisible()
})

test('finds an ETF, and shows what is inside and what it costs', async ({ page }) => {
  await page.goto('/')
  const search = page.getByRole('combobox', { name: 'Search' })
  await search.fill('niftybees')
  await expect(
    page.getByRole('option', { name: 'Nippon India ETF Nifty 50 BeES ETF NSE:NIFTYBEES' }),
  ).toBeVisible()
  await search.press('Enter')
  await expect(page).toHaveURL(/\/etfs\/NSE:NIFTYBEES$/)
  await expectChart(page, '1D')
  await expect(page.getByRole('region', { name: 'Buy zone · Month' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Fundamentals' })).toHaveCount(0)

  // The fee in money, for the amount and the growth that the user chooses
  const cost = page.getByRole('region', { name: 'What it costs you' })
  await expect(cost).toContainText('0.04% of your money a year')
  await expect(cost.getByRole('row', { name: /^20 years/ })).toHaveText('20 years₹1,857₹42,436')
  await cost.getByRole('textbox', { name: 'Amount to invest once' }).fill('100000')
  await cost.getByRole('slider', { name: 'Growth before the fee' }).fill('0')
  await expect(cost.getByRole('row', { name: /^1 year/ })).toHaveText('1 year₹40.00₹1,000')

  const inside = page.getByRole('region', { name: "What's inside" })
  const companies = inside.getByRole('region', { name: 'Largest companies' })
  await expect(companies.getByRole('listitem')).toHaveCount(8)
  await companies.getByRole('button', { name: 'Show all 29' }).click()
  await expect(companies.getByRole('listitem')).toHaveCount(29)
  await inside.getByRole('link', { name: 'NIFTY 50' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'NIFTY 50' })).toBeVisible()

  // Gold isn't a company
  await page.goto('/etfs/NYSE:GLD')
  await expect(inside).toContainText('One unit stands for about 0.092 troy ounces')
  await expect(companies).toHaveCount(0)
  const news = page.getByRole('region', { name: 'ETF news', exact: true })
  await expect(page.getByRole('region', { name: 'ETF news headlines' })).toBeVisible()
  await expect(news.getByRole('link', { name: /\bgold\b/i })).toHaveCount(4)
  await expect(news.getByRole('link', { name: /^Google News about gold/ })).toHaveAttribute(
    'href',
    /^https:\/\/news\.google\.com\/search\?q=Price\+of\+gold/,
  )
  await expect(page.getByRole('radio', { name: 'US', exact: true })).toBeChecked()
})

test('finds a REIT, and shows how much of its payouts is own money', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-28T06:00:00Z') })
  await page.goto('/')
  const search = page.getByRole('combobox', { name: 'Search' })
  await search.fill('reit')
  await page.getByRole('option', { name: 'Embassy Office Parks REIT REIT NSE:EMBASSY' }).click()
  await expect(page).toHaveURL(/\/trusts\/NSE:EMBASSY$/)
  await expectChart(page, '1D')

  const payouts = page.getByRole('region', { name: 'What it pays you' })
  await expect(payouts).toContainText(/of its price in a year, \d\.\d% without your own money/)
  const parts = payouts.getByRole('region', { name: 'What it is made of' })
  await expect(parts).toContainText(/₹\d\d\.\d\d was your own money coming back/)
  await expect(parts.getByRole('listitem')).toHaveCount(3)
  await payouts.getByRole('textbox', { name: 'If you had put in' }).fill('100000')
  await expect(payouts).toContainText(/pays about ₹\d,\d{3} before tax/)
  await expect(page.getByRole('region', { name: 'What it owns' })).toContainText('93.0%')
  await expect(page.getByRole('region', { name: 'Trust news', exact: true })).toContainText(
    'Sample stories',
  )

  // US trusts publish the split once a year, so that of the year in progress isn't known
  await page.goto('/trusts/NYSE:O')
  await expect(parts).toContainText('paid out in 2025')
  await expect(payouts.getByRole('row', { name: /2026.*Not known yet/ })).toHaveCount(5)
  await expect(page.getByRole('radio', { name: 'US', exact: true })).toBeChecked()

  // All of it is earned
  await page.goto('/trusts/NYSE:SPG')
  await expect(parts).toContainText('all of it was earned')
})

test('shows each way to invest, and leads to its list and lesson', async ({ page }) => {
  await page.goto('/')
  const ways = page.getByRole('region', { name: 'Ways to invest' })
  await expect(ways.getByRole('heading', { level: 3 })).toHaveText([
    'One company',
    'Many companies at once',
    'Gold',
    'Buildings and roads',
  ])
  await expect(ways).toContainText('5 REITs and 3 InvITs')

  // Gold only, without the funds that hold companies
  await ways.getByRole('link', { name: 'See all gold ETFs' }).click()
  await expect(page).toHaveURL(/\/screener\?market=IN&type=etf&holds=gold$/)
  await expect(page.getByRole('region', { name: 'Results' })).toContainText(
    '2 of 7 Indian ETFs match',
  )
  await page.goBack()
  await ways.getByRole('link', { name: 'Learn about ETFs' }).click()
  await expect(page).toHaveURL(/\/learn#etfs$/)
  await expect(page.getByRole('heading', { name: 'What is an ETF?' })).toBeInViewport()

  // The US has no InvITs
  await page.goto('/')
  await page.getByRole('radio', { name: 'US', exact: true }).click()
  await expect(ways).toContainText('8 REITs')
  await expect(ways).not.toContainText('InvIT')
})
