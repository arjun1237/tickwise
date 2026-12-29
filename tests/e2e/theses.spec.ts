import { expect, openMore, test } from './app.ts'

test('tells on any page when a condition of a thesis no longer holds', async ({ page }) => {
  await page.clock.install({ time: '2026-10-05T12:00:00+05:30' })
  await page.goto('/stocks/NSE:TCS')
  await openMore(page)
  await page.getByRole('link', { name: 'Start a thesis' }).click()
  await page.getByRole('textbox', { name: /^1. Why do you own it/ }).fill('The trend is up')
  await page.getByRole('button', { name: 'Rising price' }).click()
  const limit = page.getByRole('textbox', { name: 'Price stays within' })
  await limit.fill('none')
  await expect(page.getByRole('button', { name: 'Save thesis' })).toBeDisabled()
  await limit.fill('1')
  await page.getByRole('button', { name: 'Save thesis' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await openMore(page)
  await page.getByRole('link', { name: 'Your thesis' }).click()
  const thesis = page.getByRole('article', { name: 'Thesis on NSE:TCS' })
  await expect(thesis).toContainText('The trend is up')
  await expect(thesis).not.toContainText('No longer holds')
  await expect(thesis).toContainText(/₹[\d,.]+ [+−]?[\d.]+% today · Technology/)

  // The price falls while Tickwise is closed
  await page.clock.setSystemTime('2026-11-20T20:00:00+05:30')
  await page.goto('/about')
  const notice = page.getByRole('status', { name: 'Theses' })
  await expect(notice).toContainText('Tata Consultancy Services')
  await notice.getByRole('link', { name: 'Look at what changed' }).click()
  await expect(thesis).toContainText(/No longer holds since the close on \d+ (Oct|Nov) 2026/)

  const menu = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: /^Theses/ })
  await expect(menu).toHaveAccessibleName(/1 thesis has a condition that no longer holds/)
  // Phones have the page behind "More", so the number is there too
  const desktop = page.viewportSize()!
  await page.setViewportSize({ width: 375, height: 800 })
  await expect(page.getByRole('button', { name: /^More.*1 thesis has a condition/ })).toBeVisible()
  await page.setViewportSize(desktop)
  await thesis.getByRole('button', { name: 'Mark as seen' }).click()
  await expect(menu).toHaveAccessibleName('Theses')
  await page.reload()
  await expect(thesis).toContainText('No longer holds')
  await expect(menu).toHaveAccessibleName('Theses')

  // An easier limit is noted
  await thesis.getByRole('button', { name: /^Edit/ }).click()
  await limit.fill('60')
  await expect(page.getByText('the thesis keeps a note of that')).toBeVisible()
  await page.getByRole('button', { name: 'Save thesis' }).click()
  await thesis.getByText(/changes? since you wrote it/).click()
  await expect(thesis).toContainText('from 1% to 60%. It was broken at that time.')

  await thesis.getByRole('button', { name: /^Delete/ }).click()
  await expect(page.getByText('Write down why, before you forget')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(thesis).toContainText('The trend is up')
})

test('asks before a thesis with changes is closed, and Back closes only the modal', async ({
  page,
}) => {
  await page.goto('/stocks/NSE:TCS')
  const start = page.getByRole('link', { name: 'Start a thesis' })
  const form = page.getByRole('dialog', { name: /^Your thesis on/ })
  const reason = form.getByRole('textbox', { name: /^1. Why do you own it/ })
  await openMore(page)
  await start.click()
  await expect(reason).toBeVisible()
  // The page behind it stays where it is
  await form.getByRole('button', { name: 'Steady business' }).click()
  await form
    .getByRole('button', { name: /^Remove/ })
    .first()
    .focus()
  await page.keyboard.press('End')
  await expect(form.getByRole('button', { name: 'Dividend not cut' })).toBeInViewport()
  expect(await page.evaluate(() => scrollY)).toBe(0)
  await page.keyboard.press('Escape')
  await form.getByRole('button', { name: 'Discard' }).click()
  await expect(form).toHaveCount(0)

  await openMore(page)
  await start.click()
  await expect(reason).toBeVisible()
  await page.goBack()
  await expect(form).toHaveCount(0)
  await expect(page.getByRole('main').getByRole('button', { name: 'More' })).toBeFocused()

  await openMore(page)
  await start.click()
  await reason.fill('It earns well')
  for (const leave of [() => page.keyboard.press('Escape'), () => page.goBack()]) {
    await leave()
    await expect(form.getByText('Close without saving?')).toBeVisible()
    await form.getByRole('button', { name: 'Keep editing' }).click()
    await expect(reason).toHaveValue('It earns well')
  }
  await page.keyboard.press('Escape')
  await form.getByRole('button', { name: 'Discard' }).click()
  await expect(form).toHaveCount(0)
  await expect(page).toHaveURL(/\/stocks\/NSE:TCS$/)
})

test('checks the payouts of a REIT, from its page to the watchlist and alerts', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-28T06:00:00Z') })
  const form = page.getByRole('dialog')
  await page.goto('/trusts/NSE:EMBASSY')
  await page.getByRole('button', { name: 'Add to watchlist', exact: true }).click()
  await openMore(page)
  await page.getByRole('link', { name: 'Start a thesis' }).click()
  await expect(form.getByRole('button', { name: 'ROE' })).toHaveCount(0)
  await form.getByRole('button', { name: 'Regular payouts' }).click()
  await expect(form.getByRole('listitem')).toContainText(
    /The yearly payout isn't cut.*True now: Raised by \d+\.\d%.*Held at \d+ of the last 20 payouts/,
  )
  await form.getByRole('button', { name: 'Save thesis' }).click()
  await expect(form).toHaveCount(0)
  await openMore(page)
  await expect(page.getByRole('link', { name: 'Your thesis' })).toBeVisible()

  await page.goto('/watchlist')
  const row = page
    .getByRole('table', { name: 'REITs and InvITs' })
    .getByRole('row', { name: /Embassy/ })
  await expect(row.getByRole('link', { name: /^Your thesis/ })).toBeVisible()
  await row.getByRole('link', { name: /^Set alert/ }).click()
  await form.getByRole('button', { name: '−5%' }).click()
  await form.getByRole('button', { name: 'Set alert' }).click()
  await expect(form).toHaveCount(0)

  await page.goto('/alerts')
  await expect(page.getByRole('region', { name: 'Waiting' })).toContainText('Embassy')
  await page.goto('/theses')
  const thesis = page.getByRole('article', { name: 'Thesis on NSE:EMBASSY' })
  await expect(thesis).toContainText('The condition holds')
  await expect(thesis).toContainText(/today · REIT/)
})
