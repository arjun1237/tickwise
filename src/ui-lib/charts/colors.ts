import { useSyncExternalStore } from 'react'

const tokens = {
  background: '--card',
  text: '--muted-foreground',
  grid: '--chart-grid',
  border: '--border',
  up: '--up',
  down: '--down',
  movingAverage: '--chart-ma',
  accent: '--primary',
  warning: '--warning',
} as const

export type ChartColors = Record<keyof typeof tokens, string>

function readColors(): ChartColors {
  const style = getComputedStyle(document.documentElement)
  return Object.fromEntries(
    Object.entries(tokens).map(([name, token]) => [name, style.getPropertyValue(token).trim()]),
  ) as ChartColors
}

let cached: { key: string; colors: ChartColors } | undefined

function getSnapshot() {
  const { className, dataset } = document.documentElement
  const key = `${className}|${dataset.palette ?? ''}`
  if (cached?.key !== key) cached = { key, colors: readColors() }
  return cached.colors
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributeFilter: ['class', 'data-palette'] })
  return () => observer.disconnect()
}

/**
 * Colours from theme.css as plain values, for chart libraries that draw on a canvas and can't
 * use CSS variables. Updates when the theme or palette changes.
 */
export function useChartColors() {
  return useSyncExternalStore(subscribe, getSnapshot)
}
