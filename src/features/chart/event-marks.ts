import type { CandleMarks, DayEvent } from '@/lib/market/day-events'
import type { Candle } from '@/lib/schemas/market-data'
import type { ChartColors } from '@/ui-lib/charts/colors'
import type { Mark } from '@/ui-lib/charts/time-chart'

export const eventLetters: Record<DayEvent['kind'], string> = {
  story: 'N',
  results: 'R',
  dividend: 'D',
}

/** Arrows for unusual moves, letters for what came out, and a sign at the day being read about. */
export function eventMarks(
  found: CandleMarks[],
  candles: Pick<Candle, 'time'>[],
  day: number | null,
  colors: ChartColors,
): Mark[] {
  const chosen = day === null ? undefined : candles.findLast(({ time }) => time <= day)
  const marks = found.flatMap(({ time, up, down, kinds }): Mark[] => [
    ...(up ? [{ time, side: 'below', shape: 'arrowUp', colour: colors.up } as const] : []),
    ...(down ? [{ time, side: 'above', shape: 'arrowDown', colour: colors.down } as const] : []),
    ...(kinds.length > 0
      ? [
          {
            time,
            side: 'below',
            shape: 'circle',
            colour: colors.text,
            text: kinds.map((kind) => eventLetters[kind]).join(' '),
          } as const,
        ]
      : []),
  ])
  if (chosen) {
    marks.push({ time: chosen.time, side: 'above', shape: 'square', colour: colors.accent })
  }
  return marks.sort((a, b) => a.time - b.time)
}
