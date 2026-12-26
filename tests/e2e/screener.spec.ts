import { expect, test } from './app.ts'

test('filters a market, saves the screen and tells later which stocks joined or left', async ({
  page,
}) => {
  await page.clock.install({ time: '2026-10-14T20:00:00+05:30' })
  await page.goto('/screener')
  const results = page.getByRole('region', { name: 'Results' })
  const count = results.getByRole('status')
  const rows = results.getByRole('row')
  await expect(count).toHaveText('30 of 30 Indian stocks match')

  // An idea to start from, with a stricter limit
  await page.getByRole('button', { name: 'Rising trend', exact: true }).click()
  await expect(count).toHaveText(/^1?\d of 30/)
  const before = await rows.count()
  const limit = page.getByRole('textbox', { name: 'Below 52-week high at most in percent' })
  await limit.fill('lots')
  await expect(page.getByText('Enter a number, 0 or higher.')).toBeVisible()
  await limit.fill('5')
  await expect(page).toHaveURL(
    /market=IN&filters=average200:0\.\.,average50:0\.\.,belowHigh:\.\.5$/,
  )
  await expect.poll(() => rows.count()).toBeLessThan(before)

  // Sorted by a filter of the screen
  await results.getByRole('button', { name: 'Below 52-week high', exact: true }).click()
  await expect(results.getByRole('columnheader', { name: /^Below 52-week high/ })).toHaveAttribute(
    'aria-sort',
    'ascending',
  )

  await page.getByRole('textbox', { name: /^Save these filters/ }).fill('Near the top')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  const saved = page.getByRole('region', { name: 'Your screens' })
  await expect(saved).toContainText('The same ones as on 14 Oct 2026')

  await page.clock.setSystemTime('2026-12-28T20:00:00+05:30')
  await page.goto('/screener')
  await expect(saved).toContainText(/\d+ (joined|left).* since 14 Oct 2026/)
  await saved.getByRole('button', { name: 'Near the top', exact: true }).click()
  const changes = results.getByRole('group', { name: 'Changes' })
  await expect(changes).toContainText(/(Joined|Left): /)
  await changes.getByRole('button', { name: 'Mark as seen' }).click()
  await expect(changes).toHaveCount(0)
  await expect(saved).toContainText('The same ones as on 28 Dec 2026')

  // The other market has its own saved screens and never shares a result with this one
  await page.getByRole('radio', { name: 'US', exact: true }).click()
  await expect(count).toHaveText(/of 30 US stocks match/)
  await expect(page).toHaveURL(/market=US&filters=average200/)
  await expect(saved).toHaveCount(0)
  await expect(results).not.toContainText('₹')
})

test('says which filter leaves no stocks, in a shared link', async ({ page }) => {
  await page.goto('/screener?market=IN&filters=returnOnEquity:15..,rsi:99.9..,luck:7..')
  const results = page.getByRole('region', { name: 'Results' })
  await expect(results).toContainText('No stock passes all your filters')
  await expect(results).toContainText('What holds back the most is RSI')
  await results.getByRole('button', { name: 'Remove this filter' }).click()
  await expect(results.getByRole('status')).toHaveText(/^\d+ of 30 Indian stocks match$/)
  await expect(page).toHaveURL(/filters=returnOnEquity:15\.\.$/)
  await page.goBack()
  await expect(results).toContainText('No stock passes all your filters')
})
