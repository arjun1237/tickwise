import { Figure, Figures, Label, Line, Rule } from './drawing'
import { Lesson, Topic } from './lesson'
import { scaleTo } from './scale'

export function Risk() {
  return (
    <Lesson
      id="risk"
      remember="Decide how much you can afford to lose before you think about how much you could gain."
    >
      <Topic id="losses" />
      <p>
        After a loss you have less money left to grow. So you need a bigger gain than the loss to
        get back to where you were, and the bigger the loss, the worse this gets.
      </p>
      <RecoveryFigure />
      <Topic id="bad-stretch" />
      <p>
        A chart shows where the price ended up. An owner lives through everything in between. The
        risk reality check on a stock page therefore looks for the lowest point after every past
        purchase, and shows what it would have done to your own amount.
      </p>
      <BadStretchFigure />
      <p>
        First decide what you can accept to lose, then let that set the amount. If a bad stretch
        costs 10%, someone who can lose 2,500 would invest about 25,000. Falls bigger than any so
        far do happen.
      </p>
      <Topic id="fomo" />
      <p>
        FOMO is the fear of missing out. A price that has just jumped feels like a train that is
        leaving, but the jump is behind you: a new buyer pays the price after it. A sudden drop
        pulls in the same way, because it looks like a bargain that won&apos;t last.
      </p>
      <p>
        The FOMO check compares the latest move with this stock&apos;s own past, so 3% can be a jump
        for one stock and nothing for another. It also counts how often the price was higher some
        time after such moves, beside how often it was higher anyway. If the two are close, the jump
        told you nothing.
      </p>
      <Topic id="spreading" />
      <p>
        Any company can run into trouble, however good it looks. Spreading your money over several,
        in different sectors, makes one bad surprise hurt less. This is called diversification. It
        doesn&apos;t help when the whole market falls.
      </p>
      <SpreadFigure />
      <Topic id="past-results" />
      <Figures>
        <FuturesFigure />
        <div className="grid content-start gap-2 text-sm leading-relaxed">
          <p>
            Every chart ends today. The same past can be followed by a rise, a fall or nothing at
            all, and the chart can&apos;t tell you which.
          </p>
          <p>
            <strong className="text-foreground">Tested rules mislead too.</strong> Try enough rules
            on old prices and some will look brilliant by luck. A rule that won 7 times out of 10
            also lost 3 times, and nobody knows which one is next.
          </p>
          <p>
            <strong className="text-foreground">We forget the losers.</strong> Companies that failed
            drop out of the lists, so the past looks better than it was.
          </p>
        </div>
      </Figures>
      <Topic id="questions" />
      <ul>
        <li>Can I do without this money for as long as I plan to invest it?</li>
        <li>What would I do if it lost half its value?</li>
        <li>
          Can I explain in one sentence why I want this company, and what would change my mind?
        </li>
        <li>Am I acting on facts, or because the price is rising and others are buying?</li>
        <li>Have I counted taxes and trading costs?</li>
      </ul>
    </Lesson>
  )
}

function RecoveryFigure() {
  const rows = [
    { loss: 10, gain: 11 },
    { loss: 25, gain: 33 },
    { loss: 50, gain: 100 },
  ]
  return (
    <Figure
      label="A loss of 10% needs a gain of 11% to recover, a loss of 25% needs 33%, and a loss of 50% needs 100%."
      height={158}
      caption="100 that falls by 50% becomes 50. To get back to 100, those 50 have to double."
    >
      <Label x={102} y={16} anchor="end">
        You lose
      </Label>
      <Label x={114} y={16}>
        You need to gain
      </Label>
      {rows.map(({ loss, gain }, i) => {
        const y = 30 + i * 43
        return (
          <g key={loss}>
            <rect
              x={106 - loss * 1.1}
              y={y}
              width={loss * 1.1}
              height="26"
              rx="3"
              className="fill-down"
            />
            <rect x="110" y={y} width={gain * 1.7} height="26" rx="3" className="fill-up" />
            <Label x={98 - loss * 1.1} y={y + 18} anchor="end" className="fill-foreground">
              −{loss}%
            </Label>
            <Label x={118 + gain * 1.7} y={y + 18} className="fill-foreground">
              +{gain}%
            </Label>
          </g>
        )
      })}
    </Figure>
  )
}

function BadStretchFigure() {
  const values = [100, 103, 98, 92, 87, 82, 86, 84, 91, 95, 99, 103]
  const lowest = 5
  const scale = scaleTo(values.length, [78, 106], { right: 226, top: 12, bottom: 130 })
  const [bought, low] = [scale.y(100), scale.y(values[lowest]!)]
  return (
    <Figure
      label="A price that starts at 100, falls to 82 and ends at 103. The lowest point is 18% below the purchase."
      height={144}
      caption="It ended with a gain of 3%, but on the way the owner was down by 18%."
    >
      <Rule from={[8, bought]} to={[226, bought]} dashed />
      <Label x={232} y={bought + 14}>
        Bought at 100
      </Label>
      <Rule from={[scale.x(lowest), bought]} to={[scale.x(lowest), low]} className="stroke-down" />
      <Label x={scale.x(lowest) + 6} y={(bought + low) / 2} className="fill-down">
        −18%
      </Label>
      <Line values={values} scale={scale} width={2.5} className="stroke-primary" />
      <Label x={232} y={scale.y(103) - 2} className="fill-up">
        +3%
      </Label>
    </Figure>
  )
}

function SpreadFigure() {
  const cases = [
    { title: 'All in one company', count: 1, left: '50 of 100 left', y: 10 },
    { title: 'Spread over ten', count: 10, left: '95 of 100 left', y: 84 },
  ]
  return (
    <Figure
      label="100 invested in one company that loses half leaves 50. Spread equally over ten companies, of which one loses half, it leaves 95."
      height={150}
      legend={[
        { colour: 'bg-primary', name: 'Still there' },
        { colour: 'bg-down', name: 'Lost' },
      ]}
      caption="In both cases one company loses half its value, and the others don't change."
    >
      {cases.map(({ title, count, left, y }) => {
        const width = 324 / count
        return (
          <g key={title}>
            <Label x={8} y={y + 12} className="fill-foreground font-semibold">
              {title}
            </Label>
            <Label x={332} y={y + 12} anchor="end">
              {left}
            </Label>
            {Array.from({ length: count }, (_, i) => {
              const isLast = i === count - 1
              const kept = (width - 3) * (isLast ? 0.5 : 1)
              return (
                <g key={i}>
                  <rect
                    x={8 + i * width}
                    y={y + 22}
                    width={kept}
                    height="28"
                    className="fill-primary"
                  />
                  {isLast && (
                    <rect
                      x={8 + i * width + kept}
                      y={y + 22}
                      width={kept}
                      height="28"
                      className="fill-down"
                    />
                  )}
                </g>
              )
            })}
          </g>
        )
      })}
    </Figure>
  )
}

function FuturesFigure() {
  const past = [40, 44, 42, 48, 46, 53, 50, 57, 55, 60]
  const futures = [
    { name: 'Rise', values: [64, 62, 70, 75, 73, 82, 88], className: 'fill-up' },
    { name: 'Flat', values: [58, 62, 59, 61, 57, 60, 59], className: 'fill-foreground' },
    { name: 'Fall', values: [57, 50, 52, 43, 36, 38, 28], className: 'fill-down' },
  ]
  const COUNT = 17
  const scale = scaleTo(COUNT, [28, 88], { right: 300, top: 24, bottom: 150 })
  const today = scale.x(past.length - 1)
  return (
    <Figure
      label="One line for the past up to today, and three dashed lines after it: a rise, no change and a fall."
      height={160}
      caption="One past, three possible futures. Only afterwards does one of them look obvious."
    >
      <Rule from={[today, 22]} to={[today, 154]} className="stroke-input" />
      <Label x={today} y={14} anchor="middle">
        Today
      </Label>
      <Line values={past} scale={scale} width={2.5} className="stroke-primary" />
      {futures.map(({ name, values, className }) => (
        <g key={name}>
          <Line
            values={[...past.slice(0, -1).map(() => null), past.at(-1)!, ...values]}
            scale={scale}
            dashed
            className="stroke-muted-foreground"
          />
          <Label x={302} y={scale.y(values.at(-1)!) + 4} className={className}>
            {name}
          </Label>
        </g>
      ))}
    </Figure>
  )
}
