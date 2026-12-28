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

test('sets an alert over the results, and keeps the filters', async ({ page }) => {
  await page.goto('/screener?market=IN&filters=returnOnEquity:15..')
  const count = page.getByRole('region', { name: 'Results' }).getByRole('status')
  await expect(count).toHaveText(/^\d+ of 30 Indian stocks match$/)
  const before = await count.innerText()
  const bell = page.getByRole('link', { name: /^Set alert: / }).first()
  const name = (await bell.getAttribute('aria-label'))!.replace('Set alert: ', '')
  await bell.click()
  const form = page.getByRole('dialog')
  await expect(form).toHaveAccessibleName(`New alert for ${name}`)
  await form.getByRole('button', { name: '−5%' }).click()
  await form.getByRole('button', { name: 'Set alert' }).click()
  await expect(form).toHaveCount(0)
  const alerts = page.getByRole('link', { name: `1 alert: ${name}` })
  await expect(alerts).toBeFocused()

  await alerts.click()
  await form.getByRole('button', { name: /^Edit the alert/ }).click()
  await expect(form).toHaveAccessibleName(`Edit alert for ${name}`)
  await page.keyboard.press('Escape')
  await expect(form).toHaveCount(0)
  await expect(page).toHaveURL(/\/screener\?market=IN&filters=returnOnEquity:15\.\.$/)
  await expect(count).toHaveText(before)
})

test('filters ETFs on their own, and keeps the filters of each type', async ({ page }) => {
  // A link from before there was a choice still means stocks
  await page.goto('/screener?market=IN&filters=returnOnEquity:15..')
  const results = page.getByRole('region', { name: 'Results' })
  const count = results.getByRole('status')
  await expect(count).toHaveText(/^\d+ of 30 Indian stocks match$/)
  const name = page.getByRole('textbox', { name: /^Save these filters/ })
  await name.fill('Mine')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByText('Saved as Mine')).toBeVisible()

  await page.getByRole('radio', { name: 'ETFs' }).click()
  await expect(count).toHaveText('7 of 7 Indian ETFs match')
  await expect(page.getByRole('region', { name: 'Your screens' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Low fees', exact: true }).click()
  await expect(page).toHaveURL(/market=IN&type=etf&filters=yearlyFee:\.\.0\.1$/)
  await expect(count).toHaveText('3 of 7 Indian ETFs match')
  await expect(results).toContainText('0.04%')

  // Names are shared by both types, so one never replaces the other
  await name.fill('Mine')
  await expect(page.getByText('Your screen for stocks has this name.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeDisabled()

  await page.getByRole('radio', { name: 'US', exact: true }).click()
  await expect(count).toHaveText('3 of 7 US ETFs match')
  await page.getByRole('radio', { name: 'Stocks' }).click()
  await expect(count).toHaveText(/^\d+ of 30 US stocks match$/)
  await expect(page).toHaveURL(/market=US&filters=returnOnEquity:15\.\.$/)

  await page.getByRole('radio', { name: 'ETFs' }).click()
  await results.getByRole('link', { name: /^Vanguard S&P 500 ETF/ }).click()
  await expect(page).toHaveURL(/\/etfs\/NYSE:VOO$/)
})

test('filters REITs and InvITs by what they pay and own', async ({ page }) => {
  // Knowledge Realty has made only three payouts by then
  await page.clock.install({ time: '2026-06-15T20:00:00+05:30' })
  await page.goto('/screener?market=IN&type=etf&filters=yearlyFee:..0.1')
  const results = page.getByRole('region', { name: 'Results' })
  const count = results.getByRole('status')
  await expect(count).toHaveText('3 of 7 Indian ETFs match')
  await page.getByRole('radio', { name: 'REITs and InvITs' }).click()
  await expect(count).toHaveText('8 of 8 Indian trusts match')
  await expect(results.getByRole('columnheader', { name: /^Payout yield/ })).toHaveAttribute(
    'aria-sort',
    'descending',
  )
  const newest = results.getByRole('row', { name: /^Knowledge Realty Trust/ })
  await expect(newest).toContainText('Not known')
  await expect(results.getByRole('row').last()).toContainText('Knowledge Realty Trust')

  await page.getByRole('button', { name: 'Earned payouts', exact: true }).click()
  await expect(page).toHaveURL(/market=IN&type=trust&filters=earnedYield:4\.\.$/)
  await expect(count).toHaveText('5 of 8 Indian trusts match')
  await expect(
    page.getByText(/^Left out without this figure: Knowledge Realty Trust/),
  ).toBeVisible()
  // Most of what it pays is the investor's own money
  await expect(results).not.toContainText('Embassy')

  await page.getByRole('button', { name: 'All kinds' }).click()
  // Not `check()`, which wants the change at once: the choice goes through the address
  const powerLines = page.getByRole('checkbox', { name: /^Power lines/ })
  await powerLines.click()
  await expect(powerLines).toBeChecked()
  await page.keyboard.press('Escape')
  await expect(count).toHaveText('2 of 8 Indian trusts match')
  await expect(page).toHaveURL(/type=trust&owns=powerLines&filters=earnedYield:4\.\.$/)

  // The filters of each type are still there
  await page.getByRole('radio', { name: 'ETFs' }).click()
  await expect(count).toHaveText('3 of 7 Indian ETFs match')
  await page.getByRole('radio', { name: 'Stocks' }).click()
  await expect(count).toHaveText('30 of 30 Indian stocks match')
  await page.getByRole('radio', { name: 'REITs and InvITs' }).click()
  await expect(count).toHaveText('2 of 8 Indian trusts match')

  // No REIT owns power lines in the US, and the choice can still be taken back
  await page.getByRole('radio', { name: 'US', exact: true }).click()
  await expect(count).toHaveText('0 of 8 US REITs match')
  await page.getByRole('button', { name: 'Power lines', exact: true }).click()
  await page.getByRole('checkbox', { name: /^Power lines/ }).click()
  await page.keyboard.press('Escape')
  await expect(count).toHaveText('4 of 8 US REITs match')
  await results.getByRole('link', { name: /^Simon Property Group/ }).click()
  await expect(page).toHaveURL(/\/trusts\/NYSE:SPG$/)
})
