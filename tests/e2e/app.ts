import { test as base, expect, type Page } from '@playwright/test'

/** Like Playwright's `test`, and fails when the app reports an error in the console. */
export const test = base.extend<{ errors: string[] }>({
  errors: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text())
      })
      await use(errors)
      expect(errors, 'errors in the console').toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

/** Settings of the simulated data, as in `src/mocks/settings.ts`. Call before opening a page. */
export const simulate = (page: Page, settings: Record<string, unknown>) =>
  page.addInitScript(
    `localStorage.setItem('tickwise-simulation', ${JSON.stringify(JSON.stringify(settings))})`,
  )

export const price = (page: Page) =>
  page
    .getByRole('region', { name: 'Quote', exact: true })
    .getByText(/^[₹$][\d,.]+$/)
    .first()

/** Opens the menu at the top of the page of a stock, an ETF or a trust. */
export const openMore = (page: Page) =>
  page.getByRole('button', { name: 'More', exact: true }).and(page.locator('main button')).click()

export const chart = (page: Page) => page.getByRole('region', { name: 'Price chart' })

/** Waits until the chart is drawn, with the candles of the chosen timeframe. */
export async function expectChart(page: Page, timeframe: string) {
  await expect(chart(page).getByRole('radio', { name: timeframe, exact: true })).toBeChecked()
  await expect(chart(page).locator('canvas').first()).toBeVisible()
  await expect(chart(page).locator('[aria-busy=true]')).toHaveCount(0)
}
