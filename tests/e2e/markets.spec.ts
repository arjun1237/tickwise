import { expect, test } from './app.ts'

test('shows each market and switches between them', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('note')).toContainText('Simulated data')
  await expect(page.getByRole('heading', { name: 'NIFTY 50' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Top gainers' })).toBeVisible()
  // The heatmap loads separately
  await expect(page.locator('canvas').first()).toBeVisible()

  await page.getByRole('radio', { name: 'US', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'S&P 500' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'NIFTY 50' })).toHaveCount(0)

  await page.reload()
  await expect(page.getByRole('heading', { name: 'S&P 500' })).toBeVisible()
})

test('sums up the past year', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('region', { name: 'Unusual today' })).toContainText(/\d+ stocks/)
  await expect(page.getByRole('region', { name: 'Near the 52-week high' })).toBeVisible()

  const sectors = page.getByRole('region', { name: 'How sectors have done' })
  // The heading, all stocks together, and ten sectors
  await expect(sectors.getByRole('row')).toHaveCount(12)
  await sectors.getByRole('button', { name: 'Year' }).click()
  await expect(sectors.getByRole('columnheader', { name: 'Year' })).toHaveAttribute(
    'aria-sort',
    'descending',
  )
})

test('plays the story of the day', async ({ page }) => {
  await page.goto('/')
  const story = page.getByRole('region', { name: 'Day Story' })
  await expect(story.getByRole('link')).toHaveCount(30)
  const time = story.getByRole('slider', { name: 'Time of day' })
  const latest = await time.inputValue()

  await story.getByRole('button', { name: 'Play the day' }).click()
  await expect(time).not.toHaveValue(latest)
  await expect(time).not.toHaveValue('0')
  await story.getByRole('button', { name: 'Pause' }).click()

  await story.getByRole('button', { name: 'Back to latest' }).click()
  await expect(time).toHaveValue(latest)
})
