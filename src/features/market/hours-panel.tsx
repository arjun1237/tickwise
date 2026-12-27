import type { ReactNode } from 'react'

import { explain } from '@/lib/glossary'
import { marketHours, nextShift } from '@/lib/market/hours'
import {
  describeDay,
  describeForUser,
  describeSession,
  describeWait,
  userDay,
  userTime,
} from '@/lib/market/hours-words'
import type { Market } from '@/lib/schemas/market-data'
import { HelpTip } from '@/ui-lib/common/help-tip'

import { DayStrip } from './day-strip'
import { OpenDot } from './open-dot'

/** The two exchanges of a market keep the same hours. */
const names = { IN: 'India', US: 'United States' }
const exchanges = { IN: 'NSE and BSE', US: 'NYSE and Nasdaq' }

/** When both markets trade, on their own clocks and on the user's. */
export function HoursPanel({ now }: { now: number }) {
  return (
    <>
      <div className="flex items-center gap-1.5">
        <h2 className="font-semibold">Trading hours</h2>
        <HelpTip terms={explain('marketHours', 'earlyClose')} />
        <p className="ml-auto text-xs text-muted-foreground">
          Your time: <span className="font-mono">{`${userDay(now)}, ${userTime(now)}`}</span>
        </p>
      </div>
      <DayStrip now={now} />
      <MarketSection market="IN" now={now} />
      <MarketSection market="US" now={now} />
    </>
  )
}

function MarketSection({ market, now }: { market: Market; now: number }) {
  const hours = marketHours(now, market)
  const { isOpen, session, nextHoliday, earlyClose } = hours
  const forUser = describeForUser(session, market)
  const shift = nextShift(session, market, (time) => userTime(time))
  return (
    <section aria-label={names[market]} className="grid gap-2 border-t pt-3">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <h3 className="font-semibold">{names[market]}</h3>
        <p className="text-xs text-muted-foreground">{exchanges[market]}</p>
        <p className="ml-auto flex items-center gap-1.5 text-xs font-semibold">
          <OpenDot isOpen={isOpen} />
          {isOpen ? 'Open' : 'Closed'}
        </p>
      </div>
      <p>{describeWait(hours, now)}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
        <Row name={isOpen ? 'Today' : 'Opens next'}>{describeSession(session, market)}</Row>
        <Row name="In your time">{forUser ?? 'The same'}</Row>
        {earlyClose && (
          <Row name="Early close">
            {earlyClose.date === session.date
              ? `${isOpen ? 'Today' : 'That day'}, sooner than usual`
              : describeSession(earlyClose, market)}
          </Row>
        )}
        <Row name="Next holiday">
          {nextHoliday
            ? `${describeDay(nextHoliday.date)}, ${nextHoliday.name}`
            : 'Not published yet'}
        </Row>
      </dl>
      {shift && (
        <p className="text-xs text-secondary-foreground">
          From {userDay(shift.open)} it opens at {userTime(shift.open)} your time, as the clocks
          change.
        </p>
      )}
    </section>
  )
}

const Row = ({ name, children }: { name: string; children: ReactNode }) => (
  <>
    <dt className="text-muted-foreground">{name}</dt>
    <dd className="text-right">{children}</dd>
  </>
)
