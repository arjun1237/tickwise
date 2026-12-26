import type { Span } from '@/lib/practice/round'
import type { Direction, Sureness } from '@/lib/practice/score'

export const spanWords: Record<Span, { label: string; later: string; days: string }> = {
  week: { label: '1 week', later: 'a week later', days: '5 trading days' },
  month: { label: '1 month', later: 'a month later', days: '21 trading days' },
  year: { label: '1 year', later: 'a year later', days: '250 trading days' },
}

export const sureWords: Record<Sureness, string> = {
  0.5: 'A guess',
  0.6: 'Leaning',
  0.75: 'Fairly',
  0.9: 'Very',
}

export const directionWords: Record<Direction, string> = { higher: '▲ Higher', lower: '▼ Lower' }
