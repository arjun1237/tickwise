import type { Timeframe } from '@/lib/schemas/market-data'

/** Drawings belong to one timeframe, as their shape would change with another. */
export const drawingKey = (symbol: string, timeframe: Timeframe) => `${symbol} ${timeframe}`
