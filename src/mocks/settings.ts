import { z } from 'zod'

const KEY = 'tickwise-simulation'

const settingsSchema = z.object({
  /** Shortest and longest response time, in milliseconds. */
  delay: z.tuple([z.number().nonnegative(), z.number().nonnegative()]).catch([150, 500]),
  /** Share of requests that fail, from 0 to 1. */
  failureRate: z.number().min(0).max(1).catch(0),
  /** Limit the delay and failures to one endpoint, to test a single section. */
  only: z
    .enum([
      'instruments',
      'quotes',
      'candles',
      'fundamentals',
      'dividends',
      'ratios',
      'news',
      'day',
      'year',
      'indexCompanies',
      'etf',
      'etfs',
      'trust',
      'trusts',
    ])
    .nullable()
    .catch(null),
  /**
   * `market` moves prices only during real trading hours. `replay` repeats the last session
   * while a market is closed, so there is always something moving.
   */
  clock: z.enum(['market', 'replay']).catch('market'),
})

export type SimulationSettings = z.infer<typeof settingsSchema>
export type Endpoint = NonNullable<SimulationSettings['only']>

export const defaultSimulation = settingsSchema.parse({})

/** Saved settings can be old or edited by hand, so bad values fall back to the defaults. */
export function parseSimulation(saved: string | null): SimulationSettings {
  try {
    return settingsSchema.parse(JSON.parse(saved ?? '{}'))
  } catch {
    return defaultSimulation
  }
}

function read() {
  try {
    return parseSimulation(localStorage.getItem(KEY))
  } catch {
    return defaultSimulation // Storage is blocked
  }
}

let current = read()

export const getSimulation = () => current

function set(changes: Partial<SimulationSettings>) {
  // Strict here, unlike for saved data: a typo in the console should be reported
  const next = z
    .strictObject({
      delay: settingsSchema.shape.delay.unwrap(),
      failureRate: settingsSchema.shape.failureRate.unwrap(),
      only: settingsSchema.shape.only.unwrap(),
      clock: settingsSchema.shape.clock.unwrap(),
    })
    .parse({ ...current, ...changes })
  current = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Storage is blocked: the settings last until the next reload
  }
  return next
}

/** Available in the browser console as `simulation`. See the README. */
export const simulationControls = {
  get: getSimulation,
  set,
  reset: () => set(defaultSimulation),
}
