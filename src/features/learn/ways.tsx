import { Link } from '@tanstack/react-router'

import { costOfFee } from '@/lib/valuation/fund-cost'

import { Figure, Figures, Label } from './drawing'
import { Lesson, Topic } from './lesson'

export function WaysToInvestLesson() {
  return (
    <Lesson
      id="ways"
      remember="Before you buy anything, know what you would own, how it can earn you money, and what it costs."
    >
      <p>
        Shares of single companies are only one way to invest. Others are bought and sold on the
        same exchanges, in the same way, but you own something else.
      </p>
      <Topic id="etfs" />
      <p>
        An ETF, or exchange-traded fund, is a basket that you buy a small part of. Most ETFs follow
        an index: the fund buys the companies in it, in about the same weights. So you don&apos;t
        have to choose any of them, and the fund rises and falls with the index. Nobody can buy an
        index itself. A fund that follows it is as close as you get.
      </p>
      <EtfFigure />
      <p>
        One company in trouble hurts less that way, but when the whole market falls, the fund falls
        with it. An index fund does the same job, except that you buy it from the fund house at one
        price a day. Tickwise only covers ETFs.
      </p>
      <Topic id="fund-fees" />
      <p>
        The company that runs a fund, called the fund house, takes a fee every year: the expense
        ratio. You never get a bill, because it comes out of the fund a little every day. It looks
        tiny, but it is taken every year, and that money can&apos;t grow for you any more.
      </p>
      <FeeFigure />
      <p>
        Two funds that follow the same index hold the same companies. The fee is then the main
        difference between them that you can know in advance.
      </p>
      <Topic id="overlap" />
      <p>
        Two funds can have different names and still hold much of the same. To see how much, take
        the smaller part that each company has in the two funds, and add these up.
      </p>
      <OverlapFigure />
      <p>
        With a high overlap, both rise and fall together, so the second fund spreads your money less
        than it seems. <Link to="/compare">Compare</Link> shows the overlap of any two ETFs.
      </p>
      <Topic id="gold" />
      <p>
        A gold ETF holds gold bars in a vault instead of companies. That saves you from storing gold
        yourself. But gold has no profit, no dividend and no rent. You only gain if others pay more
        for it later.
      </p>
      <ul>
        <li>
          <strong>Why people hold it:</strong> its price often moves differently from shares, so it
          can soften a bad year for them. It doesn&apos;t always.
        </li>
        <li>
          <strong>What can go wrong:</strong> its price can fall for years, like that of anything
          else.
        </li>
        <li>
          <strong>What it costs:</strong> the fund sells a little gold to pay its fee, so the gold
          behind your unit slowly shrinks.
        </li>
      </ul>
      <Topic id="trusts" />
      <p>
        A REIT, or real estate investment trust, owns buildings such as offices, malls or
        warehouses, and collects the rent. An InvIT is the Indian kind for infrastructure, such as
        power lines and toll roads. Both have to pass on most of what they earn, so people often buy
        them for the payouts.
      </p>
      <TrustFigure />
      <p>
        Payouts aren&apos;t fixed like the interest on a deposit. They fall when tenants leave or
        when debt gets more expensive, and the price can fall too. Some rights of an InvIT, such as
        to collect a toll, end after a number of years.
      </p>
      <Topic id="payout-parts" />
      <p>
        Not always. A payout can be made of several parts, and one of them can be your own money
        coming back. It is cash in your hand, but it doesn&apos;t count as earned.
      </p>
      <PayoutFigure />
      <p>
        This part isn&apos;t a warning by itself: often a trust pays it from rent, and it only
        counts as a repayment on paper. But a yield with a lot of it looks better than it is. So
        Tickwise always shows both yields.
      </p>
      <p>
        In the US, it often comes from the tax rules. Buildings lose value on paper every year
        without costing any cash, so the profit for tax is smaller than what the trust can pay out.
        For tax, this part lowers the price you paid instead of counting as income.
      </p>
    </Lesson>
  )
}

function EtfFigure() {
  const PRICE = 200
  const parts = [
    { name: 'Company A', weight: 0.1, className: 'fill-primary' },
    { name: 'Company B', weight: 0.08, className: 'fill-warning' },
    { name: 'Company C', weight: 0.05, className: 'fill-secondary-foreground' },
    { name: '47 other companies', weight: 0.77, className: 'fill-input' },
  ]
  const startOf = (i: number) => parts.slice(0, i).reduce((sum, { weight }) => sum + weight, 0)
  return (
    <Figure
      label="One unit of a fund for 200, split over 50 companies: 20 in company A, 16 in company B, 10 in company C and 154 in the 47 others."
      height={172}
      caption="With one unit, you own a little of all 50 companies. If company A rises by 10% and nothing else moves, the fund rises by 1%."
    >
      <Label x={8} y={20} className="fill-foreground font-semibold">
        One unit of the fund
      </Label>
      <Label x={332} y={20} anchor="end">
        {PRICE}
      </Label>
      {parts.map(({ name, weight, className }, i) => (
        <g key={name}>
          <rect
            x={8 + startOf(i) * 324}
            y="32"
            width={weight * 324 - 2}
            height="26"
            rx="3"
            className={className}
          />
          <rect x="8" y={76 + i * 24} width="11" height="11" rx="2" className={className} />
          <Label x={26} y={86 + i * 24} className="fill-foreground">
            {name}
          </Label>
          <Label x={270} y={86 + i * 24} anchor="end">
            {Math.round(weight * 100)}%
          </Label>
          <Label x={332} y={86 + i * 24} anchor="end">
            {Math.round(weight * PRICE)}
          </Label>
        </g>
      ))}
    </Figure>
  )
}

function FeeFigure() {
  const funds = [0, 0.0005, 0.01].map((fee) => {
    const { withFee, cost } = costOfFee(1_000, fee, 0.08, 20)
    return { fee, left: Math.round(withFee), cost: Math.round(cost) }
  })
  const most = funds[0]!.left
  return (
    <Figure
      label="1,000 that grows by 8% a year becomes 4,661 after 20 years without a fee, 4,615 with a fee of 0.05% and 3,812 with a fee of 1%."
      height={166}
      legend={[
        { colour: 'bg-primary', name: 'What you have' },
        { colour: 'bg-warning', name: 'What the fee took' },
      ]}
      caption="1,000 after 20 years, if it grew by 8% every year. That is only an example, as nobody knows the growth. The fee of 1% took 849, and the one of 0.05% took 46."
    >
      {funds.map(({ fee, left, cost }, i) => {
        const y = 8 + i * 54
        const width = (left / most) * 324
        return (
          <g key={fee}>
            <Label x={8} y={y + 12} className="fill-foreground font-semibold">
              {fee === 0 ? 'No fee' : `Fee of ${fee * 100}% a year`}
            </Label>
            <Label x={332} y={y + 12} anchor="end">
              {left.toLocaleString('en')}
            </Label>
            <rect x="8" y={y + 20} width={width} height="20" rx="3" className="fill-primary" />
            {cost > 0 && (
              <rect
                x={8 + width + 1}
                y={y + 20}
                width={324 - width - 1}
                height="20"
                rx="2"
                className="fill-warning"
              />
            )}
          </g>
        )
      })}
    </Figure>
  )
}

function OverlapFigure() {
  const companies = [
    { name: 'Company A', one: 40, two: 20 },
    { name: 'Company B', one: 30, two: 30 },
    { name: 'Company C', one: 30, two: 0 },
    { name: 'Company D', one: 0, two: 50 },
  ]
  // 50% is 82 wide
  const widthOf = (weight: number) => weight * 1.64
  return (
    <Figure
      label="Fund 1 has 40% in company A, 30% in B and 30% in C. Fund 2 has 20% in A, 30% in B and 50% in D. They share 20% in A and 30% in B, together 50%."
      height={206}
      legend={[
        { colour: 'bg-primary', name: 'In both funds' },
        { colour: 'bg-input', name: 'In one of them only' },
      ]}
      caption="Both have at least 20% in company A and 30% in company B. So half of the money is in the same companies."
    >
      <Label x={94} y={16} className="fill-foreground font-semibold">
        Fund 1
      </Label>
      <Label x={218} y={16} className="fill-foreground font-semibold">
        Fund 2
      </Label>
      {companies.map(({ name, one, two }, i) => {
        const y = 28 + i * 36
        const shared = Math.min(one, two)
        return (
          <g key={name}>
            <Label x={8} y={y + 17}>
              {name}
            </Label>
            {[
              { x: 94, weight: one },
              { x: 218, weight: two },
            ].map(({ x, weight }) => (
              <g key={x}>
                <rect
                  x={x}
                  y={y}
                  width={widthOf(weight)}
                  height="24"
                  rx="3"
                  className="fill-input"
                />
                <rect
                  x={x}
                  y={y}
                  width={widthOf(shared)}
                  height="24"
                  rx="3"
                  className="fill-primary"
                />
                <Label x={x + widthOf(weight) + 5} y={y + 17} className="fill-foreground">
                  {weight}%
                </Label>
              </g>
            ))}
          </g>
        )
      })}
      <Label x={8} y={194} className="fill-foreground font-semibold">
        In both: 20% + 30% = 50%
      </Label>
    </Figure>
  )
}

function TrustFigure() {
  const steps = [
    { x: 8, title: 'Tenants', note: 'pay rent', amount: '100' },
    { x: 124, title: 'The trust', note: 'pays its costs', amount: '−40' },
    { x: 240, title: 'You', note: 'get a payout', amount: '55' },
  ]
  return (
    <Figure
      label="Tenants pay a rent of 100 to the trust. It spends 40 on repairs, staff and interest, and pays out 55 of the 60 that are left."
      height={124}
      caption="Of 100 in rent, 40 go to repairs, staff and interest. Of the 60 that are left, the trust pays out 55 and keeps 5. It has to pay out at least 90%, by rules that differ between India and the US."
    >
      {steps.map(({ x, title, note, amount }, i) => (
        <g key={title}>
          <rect
            x={x}
            y="12"
            width="92"
            height="100"
            rx="8"
            className={i === 2 ? 'fill-primary/15 stroke-primary' : 'fill-inset stroke-border'}
          />
          <Label x={x + 46} y={36} anchor="middle" className="fill-foreground font-semibold">
            {title}
          </Label>
          <Label x={x + 46} y={56} anchor="middle">
            {note}
          </Label>
          <Label x={x + 46} y={92} anchor="middle" className="fill-foreground text-xl font-bold">
            {amount}
          </Label>
          {i < 2 && (
            <path d={`M${x + 98} 55l12 7l-12 7z`} className="fill-muted-foreground stroke-none" />
          )}
        </g>
      ))}
    </Figure>
  )
}

function PayoutFigure() {
  // A unit that costs 100 and pays 8 in a year..
  const bars = [
    { x: 60, title: 'Trust A', earned: 5, own: 3 },
    { x: 210, title: 'Trust B', earned: 6, own: 0 },
  ]
  const HEIGHT = 15
  const BASE = 154
  return (
    <Figures>
      <Figure
        label="Two trusts whose units cost 100. Trust A pays 8, of which 5 are earned and 3 are your own money. Trust B pays 6, all of it earned."
        height={176}
        legend={[
          { colour: 'bg-primary', name: 'Earned' },
          { colour: 'bg-muted-foreground', name: 'Your own money' },
        ]}
        caption="A unit of each costs 100. Trust A pays more, but trust B earned more for you."
      >
        {bars.map(({ x, title, earned, own }) => (
          <g key={title}>
            <rect
              x={x}
              y={BASE - earned * HEIGHT}
              width="70"
              height={earned * HEIGHT}
              rx="3"
              className="fill-primary"
            />
            <Label
              x={x + 35}
              y={BASE - (earned * HEIGHT) / 2 + 5}
              anchor="middle"
              className="fill-primary-foreground font-semibold"
            >
              {earned}
            </Label>
            {own > 0 && (
              <>
                <rect
                  x={x}
                  y={BASE - (earned + own) * HEIGHT}
                  width="70"
                  height={own * HEIGHT - 2}
                  rx="3"
                  className="fill-muted-foreground"
                />
                <Label
                  x={x + 35}
                  y={BASE - (earned + own / 2) * HEIGHT + 4}
                  anchor="middle"
                  className="fill-background font-semibold"
                >
                  {own}
                </Label>
              </>
            )}
            <Label x={x + 35} y={BASE - (earned + own) * HEIGHT - 8} anchor="middle">
              Pays {earned + own}
            </Label>
            <Label
              x={x + 35}
              y={BASE + 17}
              anchor="middle"
              className="fill-foreground font-semibold"
            >
              {title}
            </Label>
          </g>
        ))}
      </Figure>
      <div className="grid content-center gap-2 text-sm leading-relaxed">
        <p>
          <strong className="text-foreground">Trust A</strong> has a payout yield of 8%: it paid 8
          for a price of 100. Without your own money, 5% is left.
        </p>
        <p>
          <strong className="text-foreground">Trust B</strong> has a yield of 6% either way.
        </p>
        <p>
          Whoever only looks at the first figure picks trust A for the wrong reason. The parts can
          also be taxed differently.
        </p>
      </div>
    </Figures>
  )
}
