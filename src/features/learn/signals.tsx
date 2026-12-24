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
