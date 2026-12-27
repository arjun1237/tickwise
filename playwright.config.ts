import { defineConfig, devices } from '@playwright/test'

const isCI = !!process.env.CI
// Not the dev server's port, so the tests can run beside it
const url = 'http://localhost:4173'

/** Smoke tests of the main journeys, on the production build with simulated data. */
export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: isCI,
  // No retries: a test that only passes sometimes should be noticed
  workers: isCI ? 2 : 4,
  // GitHub's machines differ a lot in speed, and the slow ones need over 5 seconds for a stock page.
  // Waiting longer changes nothing for a check that passes.
  timeout: isCI ? 60_000 : 30_000,
  expect: { timeout: isCI ? 15_000 : 5_000 },
  reporter: isCI ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    // The installed Chrome, so there is no browser to download
    channel: 'chrome',
    baseURL: url,
    trace: 'retain-on-failure',
    // The moving news slows down machines without a graphics chip, such as GitHub's
    contextOptions: { reducedMotion: 'reduce' },
  },
  webServer: {
    command: 'pnpm exec vite build && pnpm exec vite preview --port 4173 --strictPort',
    url,
    // Always builds, so the tests never check an old version
    reuseExistingServer: false,
  },
})
