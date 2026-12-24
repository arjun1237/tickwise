import { formatPoints, formatShare } from '@/lib/format/numbers'
import { formatMonth } from '@/lib/format/times'
import { explain, type TermId } from '@/lib/glossary'
import type { Holder, Shareholding } from '@/lib/schemas/fundamentals'
import { usePreferences } from '@/stores/preferences'
import { HelpTip } from '@/ui-lib/common/help-tip'

import { holderGrid } from './holder-layout'

const holderInfo: Record<Holder, { name: string; help: string }> = {
  promoters: { name: 'Promoters', help: 'The founders or the group that controls it' },
  foreignInstitutions: { name: 'Foreign institutions', help: 'Funds from outside India' },
  domesticInstitutions: { name: 'Domestic institutions', help: 'Indian funds and insurers' },
  insiders: { name: 'Insiders', help: 'Its directors and top managers' },
  institutions: { name: 'Institutions', help: 'Funds, pensions and insurers' },
  public: { name: 'Public', help: 'Everyone else, such as private investors' },
}

const holderTerms: Record<Holder, TermId> = {
  promoters: 'promoters',
  foreignInstitutions: 'institutions',
  domesticInstitutions: 'institutions',
  insiders: 'insiders',
  institutions: 'institutions',
  public: 'publicHolders',
}

/** Who owns the company, and how that changed in a year. */
export function ShareholdingSection({ quarters }: { quarters: Shareholding[] }) {
  const level = usePreferences((state) => state.level)
  const latest = quarters.at(-1)!
  const before = quarters.length > 4 ? quarters.at(-5) : undefined
  // Foreign and domestic institutions share an explanation
  const terms = new Set(latest.holdings.map(({ holder }) => holderTerms[holder]))

  return (
    <section aria-label="Shareholding" className="grid grid-cols-1 gap-3">
      <div className="flex items-center gap-1.5">
        <h3 className="font-semibold text-secondary-foreground">
          Who owns it{' '}
          <span className="text-xs font-normal text-muted-foreground">
            {formatMonth(latest.endDate)}
            {before && `, change since ${formatMonth(before.endDate)}`}
          </span>
        </h3>
        <HelpTip terms={explain(...terms)} />
      </div>
      <ul className={holderGrid}>
        {latest.holdings.map(({ holder, share }) => {
          const old = before?.holdings.find((item) => item.holder === holder)?.share
          const { name, help } = holderInfo[holder]
          return (
            <li key={holder} className="grid content-start gap-1.5 text-xs">
              <p className="text-muted-foreground">{name}</p>
              <p className="flex items-baseline justify-between gap-2 font-mono">
                <span className="text-base font-semibold">{formatShare(share)}</span>
                {/* Not coloured: neither way is good or bad by itself */}
                {old !== undefined && (
                  <span className="text-muted-foreground">{formatPoints(share - old)}</span>
                )}
              </p>
              <div aria-hidden className="h-1 rounded-full bg-border">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${share * 100}%` }}
                />
              </div>
              {level === 'beginner' && <p className="text-secondary-foreground">{help}</p>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
