import { likelyRange } from '@/lib/signals/receipt'

import { Figure, Label, Line, Rule } from './drawing'
import { Lesson, Topic } from './lesson'
import { scaleTo } from './scale'

export function Signals() {
  return (
    <Lesson
      id="signals"
      remember="Know where you would sell before you buy. A buy zone is a rule, and rules are often wrong."
    >
      <Topic id="buy-zone" />
      <p>
        A rising price moves up in waves. A buy zone waits for one of the small dips, called
        pullbacks, instead of buying after a jump. Tickwise draws it just below an average of the
        price, because many dips in an uptrend end near there. Many others don&apos;t.
      </p>
      <p>
        It is a range and not one price, as nobody can say exactly where a dip ends. When the price
        isn&apos;t rising there is no zone, and doing nothing is a fine answer too.
      </p>
      <Topic id="stop-and-target" />
      <p>
        Both say in advance when to sell. The stop-loss is below the zone and ends the trade with a
        small loss. The target is above it and ends the trade with a gain. If neither is reached in
        time, the rule sells anyway.
      </p>
      <TradeFigure />
      <p>
        With a target twice as far away as the stop-loss, one gain makes up for two losses. So a
        rule can lose more often than it wins and still come out even, before costs.
      </p>
      <Topic id="receipt" />
      <p>
        A signal receipt shows what following the buy zones would have done in the past, with every
        trade and after costs. Read it in this order:
      </p>
      <ul>
        <li>
          <strong className="text-foreground">Did waiting help?</strong> The receipt compares the
          setup with buying the same stock at any time. When a stock rises for years, almost any
          rule looks good on it.
        </li>
        <li>
          <strong className="text-foreground">What did a trade bring on average?</strong> Many small
          gains can be wiped out by a few big losses, so the win rate alone says little.
        </li>
        <li>
          <strong className="text-foreground">How sure is it?</strong> A few trades can turn out
          well by luck. The likely range shows how far off the win rate could be.
        </li>
      </ul>
      <LikelyRangeFigure />
      <p>
        With fewer than 30 trades Tickwise shows no win rate for the stock. You see its trades, and
        how the setup did on all stocks of that market.
      </p>
    </Lesson>
  )
}

function TradeFigure() {
  const past = [18, 30, 26, 42, 37, 56, 50, 45]
  const win = [52, 49, 63, 60, 74, 86]
  const loss = [48, 40, 36, 25]
  const [target, top, bottom, stop] = [86, 46, 41, 26]
  const scale = scaleTo(16, [14, 92], { right: 262, top: 10, bottom: 170 })
  const before = past.slice(0, -1).map(() => null)
  const levels = [
    { name: 'Target', value: target, line: 'stroke-up', text: 'fill-up' },
    { name: 'Stop-loss', value: stop, line: 'stroke-down', text: 'fill-down' },
  ]
  return (
    <Figure
      label="A price rises in waves and dips into a shaded buy zone. From there, one dashed line rises to the target and another falls to the stop-loss."
      height={180}
      caption="The same purchase can end either way. The two levels are set before it is known which."
    >
      <rect
        x={8}
        y={scale.y(top)}
        width={254}
        height={scale.y(bottom) - scale.y(top)}
        className="fill-primary/20"
      />
      <Label x={268} y={scale.y((top + bottom) / 2) + 4} className="fill-primary">
        Buy zone
      </Label>
      {levels.map(({ name, value, line, text }) => (
        <g key={name}>
          <Rule from={[8, scale.y(value)]} to={[262, scale.y(value)]} dashed className={line} />
          <Label x={268} y={scale.y(value) + 4} className={text}>
            {name}
          </Label>
        </g>
      ))}
      <Line values={past} scale={scale} width={2.5} className="stroke-primary" />
      {[win, loss].map((values) => (
        <Line
          key={values.length}
          values={[...before, past.at(-1)!, ...values]}
          scale={scale}
          dashed
          className="stroke-muted-foreground"
        />
      ))}
    </Figure>
  )
}

function LikelyRangeFigure() {
  const cases = [
    { wins: 7, count: 10, y: 14 },
    { wins: 70, count: 100, y: 78 },
  ].map((item) => ({ ...item, ...likelyRange(item.wins, item.count) }))
  const x = (share: number) => 10 + share * 320
  const percent = (share: number) => `${Math.round(share * 100)}%`
  const [few, many] = cases.map(({ low, high }) => `${percent(low)} to ${percent(high)}`)
  return (
    <Figure
      label={`Two win rates of 70%. After 10 trades the likely range is ${few}. After 100 trades it is ${many}.`}
      height={144}
      legend={[
        { colour: 'bg-primary', name: 'Win rate' },
        { colour: 'bg-primary/40', name: 'Likely range' },
      ]}
      caption="Both won 70% of their trades. After only 10 trades, the true figure could still be below half."
    >
      {cases.map(({ wins, count, y, low, high }) => (
        <g key={count}>
          <Label x={10} y={y} className="fill-foreground font-semibold">
            {wins} of {count} won
          </Label>
          <Label x={330} y={y} anchor="end">
            {percent(low)} to {percent(high)}
          </Label>
          <rect x={10} y={y + 14} width={320} height="8" rx="4" className="fill-border" />
          <rect
            x={x(low)}
            y={y + 14}
            width={x(high) - x(low)}
            height="8"
            rx="4"
            className="fill-primary/40"
          />
          <circle cx={x(wins / count)} cy={y + 18} r="6" className="fill-primary" />
        </g>
      ))}
      <Rule from={[x(0.5), 22]} to={[x(0.5), 126]} dashed />
      <Label x={x(0.5)} y={140} anchor="middle">
        Half
      </Label>
    </Figure>
  )
}
