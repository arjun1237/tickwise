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
    await expect(page.getByRole('region', { name: 'Market news headlines' }), path).toBeVisible()
  }
})

test('a page has one title and description, and changes them with the route', async ({ page }) => {
  await page.goto('/about')
  await expect(page).toHaveTitle('About · Tickwise')
  await page.getByRole('contentinfo').getByRole('link', { name: 'Glossary' }).click()
  await expect(page).toHaveTitle('Glossary · Tickwise')
  await expect(page.locator('head title')).toHaveCount(1)
  await expect(page.locator('meta[name=description]')).toHaveCount(1)
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 800 } })

  test('the menu at the bottom leads to every page', async ({ page }) => {
    await page.goto('/')
    const menu = page.getByRole('navigation', { name: 'Main' })
    await menu.getByRole('link', { name: 'Watchlist' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Watchlist' })).toBeVisible()

    const panel = page.getByRole('dialog', { name: 'More' })
    await menu.getByRole('button', { name: 'More' }).click()
    await panel.getByRole('link', { name: 'Learn' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Learn' })).toBeVisible()
    await expect(panel).toHaveCount(0)

    // Back closes the panel and stays on the page. The next one leaves it.
    await menu.getByRole('button', { name: 'More' }).click()
    await expect(panel.getByRole('button', { name: 'Switch to light theme' })).toBeVisible()
    await page.goBack()
    await expect(panel).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1, name: 'Learn' })).toBeVisible()
    await page.goBack()
    await expect(page.getByRole('heading', { level: 1, name: 'Watchlist' })).toBeVisible()
  })

  test('leads a beginner from an index to its companies and ETFs, and compares two', async ({
    page,
  }) => {
    await page.goto('/')
    const ways = page.getByRole('region', { name: 'Ways to invest' })
    await ways.getByRole('link', { name: 'NIFTY 50' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'NIFTY 50' })).toBeVisible()
    const companies = page.getByRole('table', { name: 'Companies in the NIFTY 50' })
    await companies.getByRole('link', { name: /^HDFC Bank/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'HDFC Bank' })).toBeVisible()
    await page.goBack()

    const etfs = page.getByRole('region', { name: 'ETFs that follow it' })
    await expect(etfs.getByRole('rowheader')).toHaveCount(2)
    await etfs.getByRole('link', { name: 'Compare these ETFs' }).click()
    await expect(page.getByRole('region', { name: 'Overlap', exact: true })).toContainText(
      'Practically the same',
    )
    await expect(
      page.getByRole('region', { name: 'Costs and contents', exact: true }),
    ).toContainText('Lowest: 0.04%')
  })

  for (const path of [
    '/',
    '/stocks/NSE:RELIANCE',
    '/indices/NASDAQ:IXIC',
    '/etfs/NYSE:DIA',
    '/trusts/NSE:BIRET',
    '/compare?stocks=NSE:TCS,NSE:INFY,NSE:M%26M',
    '/compare?stocks=NYSE:VOO,NASDAQ:QQQ,NYSE:GLD',
    '/compare?stocks=NSE:EMBASSY,NSE:PGINVIT,NSE:KRT',
    '/time-machine',
    '/theses?stock=NSE:TCS',
    '/alerts?stock=NSE:TCS',
    '/screener?market=IN&filters=returnOnEquity:15..,marketCap:100000..',
    '/screener?market=US&type=etf&filters=largestWeight:..15,companyCount:50..',
    '/screener?market=US&type=trust&owns=healthCare&filters=earnedYield:1..,ownMoney:..25',
    '/learn',
  ]) {
    test(`${path} doesn't scroll sideways`, async ({ page }) => {
      await page.goto(path)
      // A modal hides the page behind it from screen readers, and from this check
      const isModal = path.includes('?stock=')
      const heading = isModal
        ? page.getByRole('dialog').getByRole('heading')
        : page.getByRole('heading', { level: 1 })
      await expect(heading).toBeVisible()
      if (path === '/') {
        await expect(page.getByRole('region', { name: 'Ways to invest' })).toContainText('InvITs')
      }
      if (path.startsWith('/stocks')) await expectChart(page, '1D')
      if (path.startsWith('/indices')) {
        await expect(page.getByRole('region', { name: 'What moved it today' })).toContainText(
          'not covered',
        )
        await expect(page.getByRole('region', { name: 'Main companies' })).toContainText('Apple')
        await expect(page.getByRole('region', { name: 'Index news', exact: true })).toContainText(
          'Sample stories',
        )
      }
      if (path.startsWith('/etfs')) {
        await expectChart(page, '1D')
        await expect(page.getByRole('region', { name: "What's inside" })).toContainText(
          'Caterpillar',
        )
        await expect(page.getByRole('region', { name: 'What it costs you' })).toContainText('0.16%')
        await expect(page.getByRole('region', { name: 'ETF news', exact: true })).toContainText(
          'Sample stories',
        )
      }
      if (path.startsWith('/trusts')) {
        await expectChart(page, '1D')
        await expect(page.getByRole('region', { name: 'What it pays you' })).toContainText(
          'Latest payouts',
        )
        await expect(page.getByRole('region', { name: 'What it owns' })).toContainText('Offices')
      }
      if (path.includes('NYSE:VOO')) {
        await expect(page.getByRole('region', { name: 'Overlap' })).toContainText('Microsoft')
        await expect(
          page.getByRole('region', { name: 'Costs and contents', exact: true }),
        ).toContainText('0.03%')
        // A suggestion with a name longer than the screen
        await expect(page.getByRole('button', { name: /^Add State Street/ }).first()).toBeVisible()
      } else if (path.includes('NSE:PGINVIT')) {
        await expect(page.getByRole('region', { name: 'Performance' })).toContainText('Worst fall')
        await expect(page.getByRole('region', { name: 'Payouts', exact: true })).toContainText(
          'own money',
        )
      } else if (path.startsWith('/compare')) {
        await expect(page.getByRole('region', { name: 'Performance' })).toContainText('Worst fall')
        await expect(page.getByRole('region', { name: 'Side by side', exact: true })).toContainText(
          'P/E ratio',
        )
      }
      if (path.startsWith('/alerts')) {
        await expect(page.getByRole('textbox', { name: /^When the price/ })).toBeVisible()
      }
      if (path.startsWith('/theses')) {
        await expect(page.getByRole('textbox', { name: /^1. Why do you own it/ })).toBeVisible()
      }
      if (path.startsWith('/screener')) {
        await expect(page.getByRole('region', { name: 'Results' })).toContainText(
          /(stocks|ETFs|REITs) match/,
        )
      }
      const extra = await page
        .locator('html')
        .evaluate((html) => html.scrollWidth - html.clientWidth)
      expect(extra).toBeLessThanOrEqual(0)
      if (isModal) {
        const form = page.getByRole('dialog').locator('form > div')
        const extraInside = await form.evaluate((box) => box.scrollWidth - box.clientWidth)
        expect(extraInside).toBeLessThanOrEqual(0)
      }
    })
  }
})
