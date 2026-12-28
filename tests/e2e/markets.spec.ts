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

test('search tells indices from stocks and shows a chosen index', async ({ page }) => {
  await page.goto('/stocks/NSE:TCS')
  const search = page.getByRole('combobox', { name: 'Search' })
  await search.fill('sp500')
  await expect(page.getByRole('option', { name: 'S&P 500 Index SP:SPX' })).toBeVisible()
  await search.fill('apple')
  await expect(page.getByRole('option', { name: 'Apple Stock NASDAQ:AAPL' })).toBeVisible()

  // An index has no page yet, so its tile on Markets is shown, in its own market
  await search.fill('sp500')
  await search.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'United States' })).toBeVisible()
  const tile = page.getByRole('region', { name: 'Indices' }).getByRole('listitem')
  await expect(tile.filter({ hasText: 'S&P 500' })).toBeFocused()

  // The same one again, after scrolling away from it
  await page.evaluate('window.scrollTo(0, 1500)')
  await search.fill('sp500')
  await search.press('Enter')
  await expect(tile.filter({ hasText: 'S&P 500' })).toBeFocused()
  await expect(tile.filter({ hasText: 'S&P 500' })).toBeInViewport()

  // Comparisons take stocks only
  await page.goto('/compare')
  await page.getByRole('combobox', { name: 'Add a stock' }).fill('nifty')
  await expect(page.getByText('No stock matches “nifty”')).toBeVisible()
})
