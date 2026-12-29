import { Link, linkOptions, useLocation, useNavigate, useRouter } from '@tanstack/react-router'
import {
  BellIcon,
  BookOpenIcon,
  ChartCandlestickIcon,
  EllipsisIcon,
  FilterIcon,
  GraduationCapIcon,
  HistoryIcon,
  InfoIcon,
  LightbulbIcon,
  ScaleIcon,
  StarIcon,
  XIcon,
} from 'lucide-react'

import { AlertBadge } from '@/features/alerts'
import { ThemeToggle } from '@/features/preferences'
import { ThesisBadge } from '@/features/thesis'
import { Button } from '@/ui-lib/primitives/button'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/ui-lib/primitives/dialog'

declare module '@tanstack/react-router' {
  interface HistoryState {
    /** Set while the panel “More” is open. An entry of its own, so that Back closes only the panel. */
    isMoreOpen?: boolean
  }
}

const mainPages = linkOptions([
  { to: '/', label: 'Markets', icon: ChartCandlestickIcon },
  { to: '/watchlist', label: 'Watchlist', icon: StarIcon },
  { to: '/screener', label: 'Screener', icon: FilterIcon },
  { to: '/alerts', label: 'Alerts', icon: BellIcon },
])

const groups = [
  {
    title: 'Explore',
    links: linkOptions([{ to: '/compare', label: 'Compare', icon: ScaleIcon }]),
  },
  {
    title: 'My space',
    links: linkOptions([{ to: '/theses', label: 'Theses', icon: LightbulbIcon }]),
  },
  {
    title: 'Practise and learn',
    isWide: true,
    links: linkOptions([
      { to: '/time-machine', label: 'Time Machine', icon: HistoryIcon },
      { to: '/learn', label: 'Learn', icon: GraduationCapIcon },
      { to: '/how-it-works', label: 'How it works', icon: InfoIcon },
      { to: '/glossary', label: 'Glossary', icon: BookOpenIcon },
    ]),
  },
]
const otherPaths: string[] = groups.flatMap(({ links }) => links.map(({ to }) => to))

const itemStyle =
  'relative grid h-full w-full content-center justify-items-center gap-0.5 border-t-2 border-transparent text-2xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-[current]:border-primary aria-[current]:text-foreground aria-expanded:text-foreground'
/** Over the corner of the icon. It comes after the label, so that it is read out after it. */
const badgeStyle = 'absolute top-0.5 left-1/2'

/** The main menu on phones: a bar at the bottom, and a panel with everything that isn't in it. */
export function PhoneMenu() {
  const path = useLocation({ select: ({ pathname }) => pathname })
  const isOpen = useLocation({ select: ({ state }) => state.isMoreOpen === true })
  const navigate = useNavigate()
  const { history } = useRouter()
  const open = () =>
    void navigate({
      to: '.',
      search: true,
      hash: true,
      state: { isMoreOpen: true },
      resetScroll: false,
      hashScrollIntoView: false,
    })
  return (
    <>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 h-(--phone-menu) border-t bg-header md:hidden"
      >
        <ul className="grid h-full grid-cols-5">
          {mainPages.map(({ label, icon: Icon, ...page }) => (
            <li key={page.to}>
              <Link {...page} activeOptions={{ exact: page.to === '/' }} className={itemStyle}>
                <Icon aria-hidden className="size-5" />
                {label}
                {page.to === '/alerts' && (
                  <span className={badgeStyle}>
                    <AlertBadge />
                  </span>
                )}
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={isOpen}
              aria-current={otherPaths.includes(path) ? 'true' : undefined}
              onClick={open}
              className={itemStyle}
            >
              <EllipsisIcon aria-hidden className="size-5" />
              More
              <span className={badgeStyle}>
                <ThesisBadge />
              </span>
            </button>
          </li>
        </ul>
      </nav>
      <Dialog open={isOpen} onOpenChange={(next) => !next && history.back()}>
        <MorePanel />
      </Dialog>
    </>
  )
}

function MorePanel() {
  return (
    <DialogContent
      aria-describedby={undefined}
      className="top-auto bottom-0 w-full max-w-none rounded-b-none duration-200 sm:top-auto data-open:zoom-in-100 data-open:slide-in-from-bottom-8"
    >
      <div className="flex items-center justify-between border-b py-2 pr-2 pl-4">
        <DialogTitle>More</DialogTitle>
        <DialogClose asChild>
          <Button variant="ghost" size="icon-lg" aria-label="Close">
            <XIcon />
          </Button>
        </DialogClose>
      </div>
      <div className="grid gap-5 overflow-y-auto p-4">
        <nav aria-label="More pages" className="grid grid-cols-2 gap-x-3 gap-y-5">
          {groups.map(({ title, links, isWide }) => (
            <div key={title} className={isWide ? 'col-span-2' : undefined}>
              <h3 className="mb-2 text-xs font-medium text-muted-foreground">{title}</h3>
              <ul className={isWide ? 'grid grid-cols-2 gap-3' : undefined}>
                {links.map(({ label, icon: Icon, ...page }) => (
                  <li key={page.to}>
                    <Link
                      {...page}
                      // Takes the place of the open panel, so that Back leads to the page before
                      replace
                      className="flex min-h-12 items-center gap-2.5 rounded-lg border bg-inset px-3 py-2 font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:border-primary"
                    >
                      <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                      <span>
                        {label}
                        {page.to === '/theses' && <ThesisBadge />}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="flex items-center justify-between gap-3 border-t pt-4">
          <span className="font-medium">Theme</span>
          <ThemeToggle />
        </div>
      </div>
    </DialogContent>
  )
}
