import { expect, test } from './app.ts'

test('hides the stock until the call, then keeps the score', async ({ page }) => {
  await page.goto('/time-machine')
  const round = page.getByRole('region', { name: 'Practice round' })
  const score = page.getByRole('region', { name: 'Your score' })
  await expect(round.getByRole('heading', { name: 'Mystery stock' })).toBeVisible()
  await expect(round.locator('canvas').first()).toBeVisible()
  await expect(score).toContainText('Make your first call above')

  await round.getByRole('radio', { name: /^75%/ }).click()
  await round.getByRole('button', { name: /Higher/ }).click()
  await expect(round).toContainText(/You were (right \+75|wrong −125) points/)
  await expect(round.getByRole('heading', { name: 'Mystery stock' })).toHaveCount(0)
  await expect(score).toContainText(/Right [01] of 1/)

  // The next round is hidden again, and the score survives a reload
  await round.getByRole('button', { name: 'Next chart' }).click()
  await expect(round.getByRole('heading', { name: 'Mystery stock' })).toBeVisible()
  await page.reload()
  await expect(score).toContainText(/Right [01] of 1/)

  await score.getByRole('button', { name: 'Start over' }).click()
  await score.getByRole('button', { name: 'Delete' }).click()
  await expect(score).toContainText('Make your first call above')
})
