import { setupWorker } from 'msw/browser'

import { handlers } from './handlers'
import { simulationControls } from './settings'

declare global {
  interface Window {
    simulation?: typeof simulationControls
  }
}

/** Answers the app's API requests inside the browser. Load with a dynamic import only. */
export async function startSimulation() {
  window.simulation = simulationControls
  await setupWorker(...handlers).start({ onUnhandledFrame: 'bypass', quiet: true })
}
