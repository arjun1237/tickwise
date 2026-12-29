// Takes the picture of docs/share-image.html for link previews, and makes the logo for share menus and
// home screens from the favicon. Uses the installed Chrome.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { chromium } from '@playwright/test'

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.goto(new URL('../docs/share-image.html', import.meta.url).href)
await page.evaluate(() => document.fonts.ready)
await page.screenshot({
  path: fileURLToPath(new URL('../public/share.jpg', import.meta.url)),
  type: 'jpeg',
  quality: 90,
})

// Phones and some apps can't use the SVG. Phones round the corners themselves
const logo = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8')
await page.setViewportSize({ width: 180, height: 180 })
await page.setContent(`<style>body { margin: 0 } svg { display: block }</style>${logo}`)
await page.locator('rect').evaluate((background) => background.removeAttribute('rx'))
await page.screenshot({
  path: fileURLToPath(new URL('../public/apple-touch-icon.png', import.meta.url)),
})
await browser.close()
