import { expect, it } from 'vitest'

import {
  formatLevelMove,
  direction,
  formatAmount,
  formatCost,
  formatCount,
  formatFee,
  formatGrowth,
  formatLevel,
  formatPercent,
  formatPoints,
  formatPrice,
  formatPriceMove,
  formatRatio,
  formatShare,
  formatWeight,
} from './numbers'

it('formats prices and index levels the way each market writes them', () => {
  expect(formatPrice(123456.7, 'IN')).toBe('₹1,23,456.70')
  expect(formatPrice(123456.7, 'US')).toBe('$123,456.70')
  expect(formatPrice(-58.1, 'IN')).toBe('−₹58.10')
  expect(formatLevel(26000, 'IN')).toBe('26,000.00')
})

it('shows small costs with cents and larger ones without', () => {
  expect(formatCost(0.3, 'US')).toBe('$0.30')
  expect(formatCost(12345.6, 'IN')).toBe('₹12,346')
})

it('shows as much of a fee as there is', () => {
  expect(formatFee(0.0004)).toBe('0.04%')
  expect(formatFee(0.000945)).toBe('0.0945%')
  expect(formatFee(0.01)).toBe('1.00%')
})

it('rounds small weights to what is known', () => {
  expect(formatWeight(0.01)).toBe('0.01')
  expect(formatWeight(0.09169)).toBe('0.092')
})

it('always signs a move in money, unless it rounds to zero', () => {
  expect(formatPriceMove(36.2, 'IN')).toBe('+₹36.20')
  expect(formatPriceMove(-1234.5, 'US')).toBe('−$1,234.50')
  expect(formatPriceMove(-0.000001, 'IN')).toBe('₹0.00')
})

it.each([
  [18943210000000, 'IN', '₹18,94,321 Cr'],
  [19344517500000, 'IN', '₹19,34,452 Cr'],
  [12500000, 'IN', '₹1.25 Cr'],
  [250000, 'IN', '₹2.5 L'],
  [9999990, 'IN', '₹1 Cr'],
  [99999, 'IN', '₹1 L'],
  [5000, 'IN', '₹5,000'],
  [-12500000, 'IN', '−₹1.25 Cr'],
  [2.95e12, 'US', '$2.95T'],
  [999_999_999, 'US', '$1B'],
  [4_200_000, 'US', '$4.2M'],
  [0, 'US', '$0'],
] as const)('shortens %d for %s to %s', (amount, market, text) => {
  expect(formatAmount(amount, market)).toBe(text)
})

it('formats figures from company accounts', () => {
  expect(formatGrowth(0.1124)).toBe('+11.2%')
  expect(formatGrowth(-0.0341)).toBe('−3.4%')
  expect(formatGrowth(-0.0001)).toBe('0.0%')
  expect(formatShare(0.168)).toBe('16.8%')
  expect(formatPoints(-0.008)).toBe('−0.8 pts')
  expect(formatRatio(24.58)).toBe('24.6')
  expect(formatRatio(0.42, 2)).toBe('0.42')
})

it('shortens counts without a currency', () => {
  expect(formatCount(12_500_000, 'IN')).toBe('1.25 Cr')
  expect(formatCount(12_500_000, 'US')).toBe('12.5M')
})

it.each([
  [0.0124, '+1.24%', 'up'],
  [-0.0193, '−1.93%', 'down'],
  [0, '0.00%', 'flat'],
  [0.00004, '0.00%', 'flat'],
  [-0.00004, '0.00%', 'flat'],
  [0.00006, '+0.01%', 'up'],
] as const)('shows a move of %d as %s, %s', (ratio, text, way) => {
  expect(formatPercent(ratio)).toBe(text)
  expect(direction(ratio)).toBe(way)
})

it('formats moves of an index with a sign and without a currency', () => {
  expect(formatLevelMove(123456.7, 'IN')).toBe('+1,23,456.70')
  expect(formatLevelMove(-1024.352, 'US')).toBe('−1,024.35')
  expect(formatLevelMove(-0.001, 'US')).toBe('0.00')
})
