import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { heatColour } from '../src/lib/color.ts'

const css = readFileSync(new URL('../src/styles/theme.css', import.meta.url), 'utf8')

function tokens(selector: string) {
  const start = css.indexOf(`\n${selector} {`)
  if (start === -1) throw new Error(`${selector} not found in theme.css`)
  const block = css.slice(start, css.indexOf('\n}', start))
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((match) => [match[1], match[2]]),
  ) as Record<string, string>
}

function luminance(hex: string) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string) {
  const [light = 0, dark = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

const light = tokens(':root')
const dark = tokens('.dark')

it('defines the same colours in both themes', () => {
  expect(Object.keys(dark).sort()).toEqual(Object.keys(light).sort())
})

describe.each(Object.entries({ light, dark }))('%s', (_, theme) => {
  const surfaces = ['background', 'header', 'card', 'inset', 'highlight']
  const texts = ['foreground', 'secondary-foreground', 'muted-foreground', 'primary', 'warning']
  const pairs = [
    ...surfaces.flatMap((surface) =>
      [...texts, 'up', 'down', 'destructive', 'chart-ma'].map((text) => [text, surface]),
    ),
    ['muted-foreground', 'muted'],
    ['secondary-foreground', 'secondary'],
    ['primary-foreground', 'primary'],
    ['company-foreground', 'company'],
  ] as [string, string][]

  // 4.5:1 is the WCAG AA minimum for normal text
  it.each(pairs)('%s is readable on %s', (text, surface) => {
    expect(contrast(theme[text] ?? '', theme[surface] ?? '')).toBeGreaterThanOrEqual(4.5)
  })

  // 3:1 is the WCAG minimum for lines and other shapes
  it.each([1, 2, 3, 4, 5])('the line of compared stock %s stands out', (number) => {
    expect(contrast(theme[`series-${number}`] ?? '', theme.card ?? '')).toBeGreaterThanOrEqual(3)
  })

  it.each(['up', 'down'])('heatmap labels are readable on the strongest %s colour', (move) => {
    const tile = heatColour(1, { up: theme[move] ?? '', down: '#000000', flat: theme.muted ?? '' })
    expect(contrast(theme.foreground ?? '', tile)).toBeGreaterThanOrEqual(4.5)
  })
})
