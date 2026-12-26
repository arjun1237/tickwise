import { expect, test } from './app.ts'

test('shows each market and switches between them', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('note')).toContainText('Simulated data')
  await expect(page.getByRole('heading', { name: 'NIFTY 50', exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Top gainers' })).toBeVisible()
  // The heatmap loads separately
  await expect(page.locator('canvas').first()).toBeVisible()

  await page.getByRole('radio', { name: 'US', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'S&P 500', exact: true })).toBeVisible()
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

  await story.getByRole('button', { name: 'Play the day' }).click()
  await expect(time).not.toHaveValue(latest)
  await expect(time).not.toHaveValue('0')
  await story.getByRole('button', { name: 'Pause' }).click()

  await story.getByRole('button', { name: 'Back to latest' }).click()
  await expect(time).toHaveValue(latest)
})
