import { Link, linkOptions } from '@tanstack/react-router'

const groups = [
  {
    title: 'Product',
    links: linkOptions([
      { to: '/', label: 'Markets' },
      { to: '/watchlist', label: 'Watchlist' },
      { to: '/screener', label: 'Screener' },
      { to: '/compare', label: 'Compare' },
      { to: '/time-machine', label: 'Time Machine' },
      { to: '/theses', label: 'Theses' },
      { to: '/alerts', label: 'Alerts' },
    ]),
  },
  {
    title: 'Learn',
    links: linkOptions([
      { to: '/learn', label: 'Learn the basics' },
      { to: '/how-it-works', label: 'How it works' },
      { to: '/glossary', label: 'Glossary' },
      { to: '/data-and-methods', label: 'Data and methods' },
    ]),
  },
  {
    title: 'Tickwise',
    links: linkOptions([
      { to: '/about', label: 'About' },
      { to: '/disclaimer', label: 'Disclaimer' },
      { to: '/privacy', label: 'Privacy' },
    ]),
  },
]

export function Footer() {
  return (
    <footer className="border-t bg-header text-sm text-muted-foreground">
      <div className="mx-auto grid max-w-[1360px] gap-8 px-4 py-8 md:px-6">
        <div className="flex flex-wrap justify-between gap-x-16 gap-y-8">
          <div className="grid content-start gap-1">
            <p className="font-semibold text-foreground">Tickwise</p>
            <p>Stock analysis for India and the US.</p>
          </div>
          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-x-12 gap-y-6 sm:grid-cols-3 sm:gap-x-16"
          >
            {groups.map(({ title, links }) => (
              <div key={title}>
                <h2 className="mb-1 font-semibold text-foreground">{title}</h2>
                <ul>
                  {links.map(({ label, ...page }) => (
                    <li key={page.to}>
                      <Link
                        {...page}
                        activeOptions={{ exact: page.to === '/' }}
                        className="inline-block rounded-sm py-1 outline-none hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:text-foreground"
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="grid gap-1.5 border-t pt-6 text-xs">
          <p>
            Signals are historical statistics, not investment advice. Past results don&apos;t
            predict future returns, and you can lose money by investing.
          </p>
          {import.meta.env.VITE_DATA_SOURCE === 'simulated' && (
            <p>Prices, company accounts and all other figures are simulated, not market data.</p>
          )}
          <p>© 2026 Tickwise</p>
        </div>
      </div>
    </footer>
  )
}
