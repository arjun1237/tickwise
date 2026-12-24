import { expect, expectChart, test } from './app.ts'

test('every page linked from the navigation and the footer opens', async ({ page }) => {
  await page.goto('/')
  const links = page.locator('nav a, footer a[href^="/"]')
  await expect(links.first()).toBeVisible()
  const paths = await links.evaluateAll((all) => all.map((link) => link.getAttribute('href')!))
  expect(paths.length).toBeGreaterThan(10)

  for (const path of new Set(paths)) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 }), path).toBeVisible()
    await expect(page.getByText('Page not found'), path).toHaveCount(0)
  }
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 800 } })

  for (const path of ['/', '/stocks/NSE:RELIANCE', '/learn']) {
    test(`${path} doesn't scroll sideways`, async ({ page }) => {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      if (path.startsWith('/stocks')) await expectChart(page, '1D')
      const extra = await page
        .locator('html')
        .evaluate((html) => html.scrollWidth - html.clientWidth)
      expect(extra).toBeLessThanOrEqual(0)
    })
  }
})
