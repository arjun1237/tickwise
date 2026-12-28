import { Figure, Figures, Label, Line, Rule } from './drawing'
import { Lesson, Topic } from './lesson'
import { scaleTo } from './scale'

export function Basics() {
  return (
    <Lesson
      id="basics"
      remember="The price of one share says nothing about how big or how cheap a company is."
    >
      <Topic id="share" />
      <p>
        A company is divided into equal parts called shares, or stock. If you own a share, you own
        that part of the company. You gain when others will pay more for it later, or when the
        company pays part of its profit to shareholders, which is called a dividend. You lose when
        the price falls below what you paid.
      </p>
      <Figures>
        <OwnershipFigure />
        <PriceFigure />
      </Figures>
      <Topic id="company-size" />
      <p>
        Multiply the price by the number of shares and you get the market cap: what the whole
        company is worth. A share that costs more doesn&apos;t belong to a bigger company.
      </p>
      <MarketCapFigure />
      <Topic id="indices" />
      <p>
        An index, such as the NIFTY 50 or the S&amp;P 500, follows many stocks at once. It answers
        &ldquo;how is the market doing?&rdquo; with one figure. A sector is a group of companies in
        the same business, such as banks or energy. They often move together, because the same news
        affects them all.
      </p>
      <p>
        Each company has a weight in the index. If a company with a weight of 10% rises by 2%, the
        index rises by 0.2%, as long as nothing else moves. So a few very large companies can lift
        an index on a day when most of its companies fall.
      </p>
      <IndexFigure />
    </Lesson>
  )
}

function OwnershipFigure() {
  return (
    <Figure
      label="A company drawn as 100 small squares. One square is highlighted: a single share, or 1% of the company."
      height={160}
      caption="With 1 of a company's 100 shares, you own 1% of it. Real companies have millions of shares or more."
    >
      {Array.from({ length: 100 }, (_, i) => (
        <rect
          key={i}
          x={16 + (i % 10) * 14}
          y={12 + Math.floor(i / 10) * 14}
          width="11"
          height="11"
          rx="2"
          className={i === 34 ? 'fill-primary' : 'fill-input'}
        />
      ))}
      <Rule from={[84, 60]} to={[186, 60]} className="stroke-primary" />
      <Label x={192} y={58} className="fill-foreground font-semibold">
        Your share
      </Label>
      <Label x={192} y={76}>
        1 of 100 = 1%
      </Label>
    </Figure>
  )
}

function PriceFigure() {
  const sides = [
    { x: 85, title: 'More want to buy', result: 'Price rises', buyers: 5, sellers: 2, up: true },
    { x: 255, title: 'More want to sell', result: 'Price falls', buyers: 2, sellers: 5, up: false },
  ]
  return (
    <Figure
      label="Two situations. With five buyers and two sellers the price rises. With two buyers and five sellers it falls."
      height={160}
      caption="A price is what buyers and sellers agree on at that moment. News, results and mood change how many there are of each."
    >
      <Rule from={[170, 10]} to={[170, 150]} className="stroke-border" />
      {sides.map(({ x, title, result, buyers, sellers, up }) => (
        <g key={title}>
          <Label x={x} y={22} anchor="middle" className="fill-foreground font-semibold">
            {title}
          </Label>
          {[
            { name: 'Buyers', count: buyers, y: 48, colour: 'fill-primary' },
            { name: 'Sellers', count: sellers, y: 78, colour: 'fill-warning' },
          ].map(({ name, count, y, colour }) => (
            <g key={name}>
              <Label x={x - 70} y={y + 4}>
                {name}
              </Label>
              {Array.from({ length: count }, (_, i) => (
                <circle key={i} cx={x - 12 + i * 17} cy={y} r="6" className={colour} />
              ))}
            </g>
          ))}
          <path
            d={up ? `M${x - 58} 132l10-16l10 16z` : `M${x - 58} 116l10 16l10-16z`}
            className={up ? 'fill-up' : 'fill-down'}
          />
          <Label x={x - 28} y={130} className={up ? 'fill-up' : 'fill-down'}>
            {result}
          </Label>
        </g>
      ))}
    </Figure>
  )
}

function MarketCapFigure() {
  const companies = [
    { name: 'Company A', sum: '500 × 10 shares = 5,000', price: 500, value: 5_000, y: 10 },
    { name: 'Company B', sum: '50 × 200 shares = 10,000', price: 50, value: 10_000, y: 98 },
  ]
  return (
    <Figure
      label="Company A has a share price of 500 and 10 shares, so it is worth 5,000. Company B has a share price of 50 and 200 shares, so it is worth 10,000."
      height={178}
      legend={[
        { colour: 'bg-muted-foreground', name: 'Price of one share' },
        { colour: 'bg-primary', name: 'Worth of the whole company' },
      ]}
      caption="A share of company A costs ten times as much, but company B is worth twice as much."
    >
      {companies.map(({ name, sum, price, value, y }) => (
        <g key={name}>
          <Label x={8} y={y + 12} className="fill-foreground font-semibold">
            {name}
          </Label>
          <Label x={332} y={y + 12} anchor="end">
            {sum}
          </Label>
          <rect
            x="8"
            y={y + 24}
            width={(price / 500) * 160}
            height="14"
            rx="3"
            className="fill-muted-foreground"
          />
          <rect
            x="8"
            y={y + 44}
            width={(value / 10_000) * 324}
            height="20"
            rx="3"
            className="fill-primary"
          />
        </g>
      ))}
    </Figure>
  )
}

function IndexFigure() {
  const COUNT = 40
  const stocks = [
    { lift: 0.5, swing: 5, speed: 3.1 },
    { lift: 0.1, swing: 7, speed: 4.3 },
    { lift: -0.3, swing: 4, speed: 5.2 },
    { lift: 0.7, swing: 6, speed: 6.4 },
  ].map(({ lift, swing, speed }) =>
    Array.from({ length: COUNT }, (_, i) => lift * i + swing * Math.sin(i / speed)),
  )
  const index = Array.from(
    { length: COUNT },
    (_, i) => stocks.reduce((sum, stock) => sum + stock[i]!, 0) / stocks.length,
  )
  const scale = scaleTo(COUNT, stocks.flat(), { bottom: 140 })
  return (
    <Figure
      label="Four stocks that move differently, with one thick line for their average."
      height={150}
      legend={[
        { colour: 'bg-muted-foreground', name: 'Four stocks' },
        { colour: 'bg-primary', name: 'Their index' },
      ]}
      caption="The index is an average, so it moves less than most of its stocks. It can rise on a day when some of them fall. In most indices, bigger companies count for more."
    >
      {stocks.map((stock, i) => (
        <Line
          key={i}
          values={stock}
          scale={scale}
          width={1.2}
          className="stroke-muted-foreground/60"
        />
      ))}
      <Line values={index} scale={scale} width={3.5} className="stroke-primary" />
    </Figure>
  )
}
