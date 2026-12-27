import type { Alert, Hit } from '@/lib/alerts/alerts'
import { describeHit } from '@/lib/alerts/words'

export type Permission = 'on' | 'refused' | 'unavailable'

/** Shows a notification of the computer. False where the browser can't, as on Android. */
function show(title: string, body: string, tag: string) {
  try {
    new Notification(title, { body, tag })
    return true
  } catch {
    return false
  }
}

/** Asks the browser for permission, and shows a first one so that the user knows how it looks. */
export async function askToNotify(): Promise<Permission> {
  if (!('Notification' in window)) return 'unavailable'
  if ((await Notification.requestPermission()) !== 'granted') return 'refused'
  const worked = show('Tickwise', 'This is how an alert will look.', 'tickwise-example')
  return worked ? 'on' : 'unavailable'
}

/** For an alert that is reached while the user looks at something else. */
export function notify(name: string, alert: Alert, hit: Hit) {
  if (!document.hidden || !('Notification' in window)) return
  if (Notification.permission !== 'granted') return
  const note = alert.note ? `\nYour note: ${alert.note}` : ''
  show(name, `${describeHit(alert, hit)}. Simulated data.${note}`, alert.id)
}
