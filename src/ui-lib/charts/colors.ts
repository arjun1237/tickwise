import { useSyncExternalStore } from 'react'

import { inkNames, type Ink, type NamedInk } from '@/lib/drawing'

const tokens = {
  background: '--card',
  text: '--muted-foreground',
  strongText: '--foreground',
  tile: '--muted',
  grid: '--chart-grid',
  border: '--border',
  up: '--up',
  down: '--down',
  movingAverage: '--chart-ma',
  ink: '--ink',
  accent: '--primary',
  warning: '--warning',
  series1: '--series-1',
  series2: '--series-2',
  series3: '--series-3',
  series4: '--series-4',
  series5: '--series-5',
} as const

export type ChartColors = Record<keyof typeof tokens, string>

const inks: Record<NamedInk, keyof ChartColors> = {
  pink: 'series5',
  teal: 'accent',
  orange: 'series2',
  purple: 'series3',
  gold: 'series4',
  contrast: 'ink',
}

/** The colour of a drawing as a plain value. */
export const inkColour = (ink: Ink, colors: ChartColors) =>
  ink in inks ? colors[inks[ink as NamedInk]] : ink

/** The name of a colour of the theme, as it looks now. */
export const inkName = (ink: NamedInk, colors: ChartColors) =>
  ink === 'contrast' && parseInt(colors.ink.slice(1), 16) > 0 ? 'White' : inkNames[ink]

function readColors(): ChartColors {
  const style = getComputedStyle(document.documentElement)
  return Object.fromEntries(
    Object.entries(tokens).map(([name, token]) => [name, style.getPropertyValue(token).trim()]),
  ) as ChartColors
}

let cached: { key: string; colors: ChartColors } | undefined

function getSnapshot() {
  const key = document.documentElement.className
  if (cached?.key !== key) cached = { key, colors: readColors() }
  return cached.colors
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributeFilter: ['class'] })
  return () => observer.disconnect()
}

/**
 * Colours from theme.css as plain values, for chart libraries that draw on a canvas and can't
 * use CSS variables. Updates when the theme changes.
 */
export function useChartColors() {
  return useSyncExternalStore(subscribe, getSnapshot)
}
