// Takes the picture of docs/share-image.html for link previews, with the installed Chrome.
import { fileURLToPath } from 'node:url'

import { chromium } from '@playwright/test'

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.goto(new URL('../docs/share-image.html', import.meta.url).href)
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: fileURLToPath(new URL('../public/share.png', import.meta.url)) })
await browser.close()
