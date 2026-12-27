import { useState } from 'react'

import { useAlertSettings } from '@/stores/alerts'
import { Panel } from '@/ui-lib/common/panel'
import { Button } from '@/ui-lib/primitives/button'

import { askToNotify, type Permission } from './notification'

const problems: Record<Exclude<Permission, 'on'>, string> = {
  refused:
    'Your browser doesn’t allow notifications from Tickwise. You can change that in its settings for this site.',
  unavailable: 'This browser can’t show them. The note inside Tickwise still works.',
}

/** What alerts can and can't do, and a switch for notifications of the computer. */
export function NotifySwitch() {
  const { notifies, setNotifies } = useAlertSettings()
  const [problem, setProblem] = useState<Exclude<Permission, 'on'> | null>(null)
  // The permission can be taken back in the browser at any time
  const isOn = notifies && 'Notification' in window && Notification.permission === 'granted'
  const turnOn = async () => {
    const answer = await askToNotify()
    setNotifies(answer === 'on')
    setProblem(answer === 'on' ? null : answer)
  }
  return (
    <Panel title="How alerts reach you">
      <div className="grid justify-items-start gap-2 p-4 text-sm text-secondary-foreground">
        <ul className="grid list-disc gap-1 pl-4">
          <li>While Tickwise is open, a note appears on whatever page you are on.</li>
          <li>
            While it is closed, nothing is checked. When you come back, it goes through what you
            missed and tells you when an alert was reached.
          </li>
          <li>Each alert tells you once, and waits for a year at most.</li>
        </ul>
        <p>
          If Tickwise is open in a tab you aren&apos;t looking at, it can also show a notification
          on this computer.
        </p>
        <Button
          variant="outline"
          aria-pressed={isOn}
          onClick={() => {
            if (isOn) setNotifies(false)
            else void turnOn()
          }}
        >
          {isOn ? 'Turn notifications off' : 'Turn notifications on'}
        </Button>
        <p role="status" className="text-xs">
          {problem ? problems[problem] : isOn && 'Notifications are on.'}
        </p>
      </div>
    </Panel>
  )
}
