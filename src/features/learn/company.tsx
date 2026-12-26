import { Figure, Figures, Label, Rule } from './drawing'
import { Lesson, Topic } from './lesson'

// One made-up company for the whole lesson, so the figures connect: 100 shares at a price of 200
const example = [
  { name: 'Market cap', full: 'Market capitalisation', sum: '200 × 100 shares', result: '20,000' },
  { name: 'EPS', full: 'Earnings per share', sum: '1,000 profit ÷ 100 shares', result: '10' },
  { name: 'P/E', full: 'Price-to-earnings ratio', sum: '200 price ÷ 10 EPS', result: '20' },
  { name: 'Net margin', sum: '1,000 profit ÷ 10,000 revenue', result: '10%' },
  { name: 'ROE', full: 'Return on equity', sum: '1,000 profit ÷ 5,000 equity', result: '20%' },
  { name: 'Debt / Equity', sum: '2,500 debt ÷ 5,000 equity', result: '0.5' },
  { name: 'Dividend yield', sum: '4 dividend per share ÷ 200 price', result: '2%' },
]

export function JudgingACompany() {
  return (
    <Lesson
      id="company"
      remember="No single ratio decides. Compare a company with its own past and with others in its sector, and ask why it differs."
    >
      <p>
        A chart shows what people pay for a share. The accounts show what they get for it. This
        lesson uses one made-up company with 100 shares, a price of 200 per share and these yearly
        accounts.
      </p>
      <Topic id="profit" />
      <Figures>
        <ProfitFigure />
        <BalanceFigure />
      </Figures>
      <Topic id="ratios" />
      <p>Every ratio on a stock page comes from a few of these figures.</p>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b text-left">
              <th className="px-4 py-2 font-medium">Ratio</th>
              <th className="px-4 py-2 font-medium">Calculation</th>
              <th className="px-4 py-2 text-right font-medium">Result</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {example.map(({ name, full, sum, result }) => (
              <tr key={name}>
                <th scope="row" className="px-4 py-2.5 text-left font-semibold text-foreground">
                  {name}
                  {full && (
                    <span className="block text-xs font-normal text-muted-foreground">{full}</span>
                  )}
                </th>
                <td className="px-4 py-2.5">{sum}</td>
                <td className="px-4 py-2.5 text-right font-mono text-foreground">{result}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Topic id="pe" />
      <p>
        The P/E compares the price with the profit. At a P/E of 20, it takes 20 years of
        today&apos;s profit to add up to the price. That sounds long, but profits can grow.
      </p>
      <PeFigure />
      <ul>
        <li>
          <strong>A high P/E</strong> often means that people expect fast growth. If it doesn&apos;t
          come, the price can fall hard.
        </li>
        <li>
          <strong>A low P/E</strong> can be a bargain, or a sign that people expect profits to fall.
        </li>
        <li>
          <strong>No P/E</strong> means that the company made a loss.
        </li>
      </ul>
      <Topic id="price-counts-on" />
      <p>
        You can turn the question around. Say you want to earn 10% a year with the share above. Then
        200 today has to become about 322 in five years. If people still pay a P/E of 20 then, the
        profit per share has to grow from 10 to about 16. That is what the price counts on: 10% more
        profit every year.
      </p>
      <PricedInFigure />
      <p>
        Now you can judge it. Has the company grown that fast before? If people only pay a P/E of 15
        by then, the profit has to reach about 21 instead, which is 16.5% more every year. Investors
        call this a reverse DCF, and every stock page works it out under What-if valuation. It also
        counts the dividends, which this example leaves out.
      </p>
      <Topic id="debt" />
      <p>
        Debt helps a company grow, but the interest has to be paid in bad years too. Debt / Equity
        compares what it borrowed with the shareholders&apos; own money. What is normal depends on
        the sector: a power company usually has far more debt than a software company. For banks the
        ratio says little, because borrowing is their business.
      </p>
      <Topic id="dividends" />
      <p>
        Many companies pay part of their profit to shareholders: often every quarter in the US, and
        once or a few times a year in India. Who gets a payment depends on one day, the ex-dividend
        date. You have to own the share before it.
      </p>
      <DividendFigure />
      <p>
        A dividend isn&apos;t free money. The cash leaves the company, so the price tends to fall by
        about that amount on the ex-dividend date. What counts over the years is the price and the
        dividends together, which is called the total return.
      </p>
      <Topic id="dividend-yield" />
      <p>
        The yield is the dividend divided by the price. So it rises when the company pays more, but
        also when the price falls.
      </p>
      <YieldFigure />
    </Lesson>
  )
}

function ProfitFigure() {
  // Out of a revenue of 10,000. The bar is 324 wide.
  const parts = [
    { name: 'Costs', amount: '7,600', width: 0.76, className: 'fill-input' },
    { name: 'Interest and tax', amount: '1,400', width: 0.14, className: 'fill-muted-foreground' },
    { name: 'Net profit', amount: '1,000', width: 0.1, className: 'fill-primary' },
  ]
  const startOf = (i: number) => parts.slice(0, i).reduce((sum, { width }) => sum + width, 0)
  return (
    <Figure
      label="A revenue of 10,000, split into 7,600 of costs, 1,400 of interest and tax, and a net profit of 1,000."
      height={176}
      caption="Of every 100 it sells for, 10 are left as profit. That is a net margin of 10%."
    >
      <Label x={8} y={20} className="fill-foreground font-semibold">
        Revenue
      </Label>
      <Label x={332} y={20} anchor="end">
        10,000
      </Label>
      <rect x="8" y="30" width="324" height="22" rx="3" className="fill-secondary-foreground" />
      {parts.map(({ name, amount, width, className }, i) => (
        <g key={name}>
          <rect
            x={8 + startOf(i) * 324}
            y="62"
            width={width * 324 - 2}
            height="22"
            rx="3"
            className={className}
          />
          <rect x="8" y={102 + i * 24} width="11" height="11" rx="2" className={className} />
          <Label x={26} y={112 + i * 24} className="fill-foreground">
            {name}
          </Label>
          <Label x={332} y={112 + i * 24} anchor="end">
            {amount}
          </Label>
        </g>
      ))}
    </Figure>
  )
}

function BalanceFigure() {
  return (
    <Figure
      label="Two columns of the same height. The company owns 7,500, which is paid for with 2,500 of debt and 5,000 of equity."
      height={176}
      caption="Equity is what would be left for shareholders after paying all debt. Here debt is half of it: a Debt / Equity of 0.5."
    >
      <rect x="20" y="30" width="130" height="138" rx="4" className="fill-input" />
      <Label x={85} y={20} anchor="middle">
        What it owns
      </Label>
      <Label x={85} y={104} anchor="middle" className="fill-foreground font-semibold">
        7,500
      </Label>
      <Label x={255} y={20} anchor="middle">
        Who paid for it
      </Label>
      <rect x="190" y="30" width="130" height="45" rx="4" className="fill-warning" />
      <Label x={255} y={57} anchor="middle" className="fill-background font-semibold">
        Debt 2,500
      </Label>
      <rect x="190" y="78" width="130" height="90" rx="4" className="fill-primary" />
      <Label x={255} y={127} anchor="middle" className="fill-primary-foreground font-semibold">
        Equity 5,000
      </Label>
    </Figure>
  )
}

function PeFigure() {
  const companies = [
    { name: 'P/E 10', note: '10 years of profit', years: 10, y: 24 },
    { name: 'P/E 20', note: '20 years of profit', years: 20, y: 78 },
  ]
  return (
    <Figure
      label="Two shares that both earn 10 a year. The one with a P/E of 10 costs 10 years of profit and the one with a P/E of 20 costs 20 years."
      height={122}
      caption="Both companies earn 10 per share. One costs 100 and the other 200. Each block is one year of profit."
    >
      {companies.map(({ name, note, years, y }) => (
        <g key={name}>
          <Label x={8} y={y} className="fill-foreground font-semibold">
            {name}
          </Label>
          <Label x={332} y={y} anchor="end">
            {note}
          </Label>
          {Array.from({ length: years }, (_, i) => (
            <rect
              key={i}
              x={8 + i * 16.25}
              y={y + 10}
              width="14"
              height="18"
              rx="2"
              className="fill-primary"
            />
          ))}
        </g>
      ))}
    </Figure>
  )
}

function PricedInFigure() {
  const [top, base] = [34, 128]
  // Five years of 10% more, from a profit of 10
  const profits = Array.from({ length: 6 }, (_, year) => 10 * 1.1 ** year)
  const heightOf = (profit: number) => (profit / profits.at(-1)!) * (base - top)
  return (
    <Figure
      label="The profit per share has to grow from 10 today to 16.1 after five years, by 10% every year. Without growth it would stay at 10."
      height={172}
      caption="The solid part of each bar is the profit there is today. The rest still has to come, and the price of 200 already counts on it."
    >
      {profits.map((profit, year) => (
        <g key={year}>
          <rect
            x={14 + year * 54}
            y={base - heightOf(profit)}
            width="42"
            height={heightOf(profit)}
            rx="3"
            className="fill-primary/40"
          />
          <rect
            x={14 + year * 54}
            y={base - heightOf(10)}
            width="42"
            height={heightOf(10)}
            rx="3"
            className="fill-primary"
          />
          <Label
            x={35 + year * 54}
            y={base - heightOf(profit) - 7}
            anchor="middle"
            className="fill-foreground font-semibold"
          >
            {year === 0 ? '10' : profit.toFixed(1)}
          </Label>
          <Label x={35 + year * 54} y={base + 18} anchor="middle">
            {year === 0 ? 'Now' : `Year ${year}`}
          </Label>
        </g>
      ))}
      <Label x={170} y={166} anchor="middle">
        Profit per share
      </Label>
    </Figure>
  )
}

function DividendFigure() {
  // The price before and after the date, 4 apart like the dividend
  const [before, after] = [70, 98]
  return (
    <Figure
      label="A price of 200 that falls to 196 on the ex-dividend date. Whoever bought before that date gets the dividend of 4, and whoever buys on it or later doesn't."
      height={176}
      caption="With a dividend of 4, both are equally well off: one has a share worth 196 and 4 in cash, the other paid 4 less."
    >
      <Label x={89} y={20} anchor="middle" className="fill-foreground font-semibold">
        Bought before
      </Label>
      <Label x={251} y={20} anchor="middle" className="fill-foreground font-semibold">
        Bought on it or later
      </Label>
      <Label x={89} y={before - 10} anchor="middle">
        Price 200
      </Label>
      <Label x={251} y={after - 10} anchor="middle">
        Price 196
      </Label>
      <path
        d={`M8 ${before}H170V${after}H332`}
        strokeWidth="2.5"
        className="fill-none stroke-primary"
      />
      <Rule from={[170, 30]} to={[170, 134]} dashed />
      <Label x={89} y={126} anchor="middle" className="fill-foreground">
        Gets 4 in cash
      </Label>
      <Label x={251} y={126} anchor="middle" className="fill-foreground">
        Gets no dividend
      </Label>
      <Label x={170} y={158} anchor="middle" className="fill-primary font-semibold">
        Ex-dividend date
      </Label>
    </Figure>
  )
}

function YieldFigure() {
  const cases = [
    { title: 'Before', price: 200, height: 96, yield: 'Yield 2%', x: 95 },
    { title: 'After a fall of half', price: 100, height: 48, yield: 'Yield 4%', x: 245 },
  ]
  return (
    <Figure
      label="The same dividend of 4 with two prices. At a price of 200 the yield is 2%. After the price halves to 100, it is 4%."
      height={176}
      caption="The company still pays 4 per share. The yield doubled only because the price halved, and a company in trouble may soon pay less."
    >
      {cases.map(({ title, price, height, yield: result, x }) => (
        <g key={title}>
          <Label x={x} y={18} anchor="middle">
            {title}
          </Label>
          <rect
            x={x - 40}
            y={132 - height}
            width="80"
            height={height}
            rx="3"
            className="fill-input"
          />
          <Label x={x} y={126} anchor="middle" className="fill-foreground">
            Price {price}
          </Label>
          <rect x={x - 40} y="134" width="80" height="4" className="fill-primary" />
          <Label x={x} y={160} anchor="middle" className="fill-primary font-semibold">
            {result}
          </Label>
        </g>
      ))}
      <Rule from={[170, 30]} to={[170, 160]} className="stroke-border" />
    </Figure>
  )
}
