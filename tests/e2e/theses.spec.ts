import { expect, test } from './app.ts'

test('tells on any page when a condition of a thesis no longer holds', async ({ page }) => {
  await page.clock.install({ time: '2026-10-05T12:00:00+05:30' })
  await page.goto('/stocks/NSE:TCS')
  await page.getByRole('link', { name: 'Start a thesis' }).click()
  await page.getByRole('textbox', { name: /^1. Why do you own it/ }).fill('The trend is up')
  await page.getByRole('button', { name: 'Rising price' }).click()
  const limit = page.getByRole('textbox', { name: 'Price stays within' })
  await limit.fill('none')
  await expect(page.getByRole('button', { name: 'Save thesis' })).toBeDisabled()
  await limit.fill('1')
  await page.getByRole('button', { name: 'Save thesis' }).click()
  const thesis = page.getByRole('article', { name: 'Thesis on NSE:TCS' })
  await expect(thesis).toContainText('The trend is up')
  await expect(thesis).not.toContainText('No longer holds')

  // The price falls while Tickwise is closed
  await page.clock.setSystemTime('2026-11-20T20:00:00+05:30')
  await page.goto('/about')
  const notice = page.getByRole('status', { name: 'Theses' })
  await expect(notice).toContainText('Tata Consultancy Services')
  await notice.getByRole('link', { name: 'Look at what changed' }).click()
  await expect(thesis).toContainText(/No longer holds since the close on \d+ (Oct|Nov) 2026/)

  const menu = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: /^Theses/ })
  await expect(menu).toHaveAccessibleName(/1 has a condition that no longer holds/)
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
