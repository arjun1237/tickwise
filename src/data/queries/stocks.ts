import type { Market } from '@/lib/schemas/market-data'

import { instrumentsQuery } from './instruments'

export const stocksQuery = (market: Market) => instrumentsQuery(market, 'stock')
