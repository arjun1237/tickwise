import { useState } from 'react'

import { formatRoughShare, formatScore } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import type { Span } from '@/lib/practice/round'
import { pointsFor, sureLevels, type Direction, type Sureness } from '@/lib/practice/score'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Segmented } from '@/ui-lib/common/segmented'
import { Button } from '@/ui-lib/primitives/button'

import { directionWords, spanWords, sureWords } from './words'

const levels = sureLevels.map((level) => ({
  value: String(level),
  label: formatRoughShare(level),
  description: sureWords[level],
}))

/** Asks how sure the user is, then which way. The second answer makes the call. */
export function CallForm({
  span,
  isScored,
  onCall,
}: {
  span: Span
  isScored: boolean
  onCall: (direction: Direction, sureness: Sureness) => void
}) {
  const [sureness, setSureness] = useState<Sureness>(0.6)
  return (
    <div className="flex grow flex-col gap-5">
      <div className="grid gap-2">
        <div className="flex items-center gap-1.5">
          <h3 className="font-semibold">1. How sure are you?</h3>
          <HelpTip terms={explain('sureness', 'practicePoints')} />
        </div>
        <Segmented
          label="How sure are you?"
          options={levels}
          value={String(sureness)}
          onChange={(value) => setSureness(Number(value) as Sureness)}
          className="grid grid-cols-4 [&>button]:px-1.5 [&>button]:text-center"
        />
        <p className="text-xs text-secondary-foreground">
          {sureness === 0.5 ? (
            'No points to win or lose. An honest guess is better than a bluff.'
          ) : (
            <>
              If you are right{' '}
              <span className="font-mono">{formatScore(pointsFor(sureness, true))}</span> points, if
              you are wrong{' '}
              <span className="font-mono">{formatScore(pointsFor(sureness, false))}</span>.
            </>
          )}
        </p>
      </div>
      <div className="grid gap-2">
        <h3 className="font-semibold">2. Where is the price {spanWords[span].later}?</h3>
        <div className="grid grid-cols-2 gap-2">
          {(['higher', 'lower'] as const).map((direction) => (
            <Button
              key={direction}
              variant="outline"
              className="h-12 text-base font-semibold"
              onClick={() => onCall(direction, sureness)}
            >
              {directionWords[direction]}
            </Button>
          ))}
        </div>
        <p className="text-xs text-secondary-foreground">
          This shows what happened, and you can&apos;t change your call.
        </p>
      </div>
      <p className="mt-auto text-xs text-muted-foreground">
        {isScored
          ? 'The name and the dates stay hidden until then, as you may remember what happened.'
          : 'Not scored: you can see the stock and the date, so you may know what happened.'}
      </p>
    </div>
  )
}
