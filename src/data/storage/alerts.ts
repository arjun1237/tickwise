import { useLiveQuery } from 'dexie-react-hooks'

import type { Alert, Hit } from '@/lib/alerts/alerts'

import { db } from './db'

/** Alerts, newest first, or undefined while they load. Throws if the browser blocks storage. */
export function useAlerts() {
  const result = useSavedAlerts()
  if (result && 'error' in result) {
    throw new Error("Couldn't read the alerts", { cause: result.error })
  }
  return result?.alerts
}

const none: Alert[] = []

/** The same, but none if the browser blocks storage. For parts that every page has. */
export function useAlertsIfAny(): Alert[] {
  const result = useSavedAlerts()
  return (result && 'alerts' in result && result.alerts) || none
}

function useSavedAlerts() {
  return useLiveQuery(async () => {
    try {
      return { alerts: await db.alerts.orderBy('createdAt').reverse().toArray() }
    } catch (error) {
      // As in `useWatchlist`: without this, trying again would never open the database
      db.close({ disableAutoOpen: false })
      return { error }
    }
  })
}

/** Adds an alert, or replaces the same one from before. */
export const saveAlert = (alert: Alert) => db.alerts.put(alert)

/** Puts an alert that waits for something new, or again, in the place of the one before. */
export const replaceAlert = (id: string, alert: Alert) =>
  db.transaction('rw', db.alerts, async () => {
    await db.alerts.delete(id)
    await db.alerts.put(alert)
  })

/** Changes nothing else, so the alert keeps waiting, or stays reached. */
export const changeAlertNote = (id: string, note: string) =>
  db.alerts.update(id, { note: note || undefined })

export const deleteAlert = (id: string) => db.alerts.delete(id)

/** Notes when an alert came true. False if another tab was first, or if it was deleted. */
export const markReached = async (id: string, hit: Hit) =>
  (await db.alerts
    .where('id')
    .equals(id)
    .and(({ reached }) => !reached)
    .modify({ reached: hit })) > 0

export const markAlertsSeen = (ids: string[]) =>
  db.alerts.where('id').anyOf(ids).modify({ isSeen: true })
