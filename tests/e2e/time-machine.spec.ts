import { expect, test } from './app.ts'

test('draws on the chart, and keeps its type and indicators for the next one', async ({ page }) => {
  await page.goto('/time-machine')
  const round = page.getByRole('region', { name: 'Practice round' })
  const chart = round.getByRole('img', { name: /^Price chart/ })
  const undo = round.getByRole('button', { name: 'Undo the last drawing' })
  await expect(round.locator('canvas').first()).toBeVisible()

  await round.getByRole('radio', { name: 'Heikin-Ashi' }).click()
  await round.getByRole('button', { name: 'Indicators', exact: true }).click()
  await page.getByRole('checkbox', { name: /^RSI 14/ }).check()
  await page.keyboard.press('Escape')
  await expect(round.getByRole('term').filter({ hasText: 'RSI 14' })).toBeVisible()

  const drag = async () => {
    await chart.scrollIntoViewIfNeeded()
    const { x, y } = (await chart.boundingBox())!
    await page.mouse.move(x + 60, y + 60)
    await page.mouse.down()
    await page.mouse.move(x + 200, y + 160, { steps: 5 })
    await page.mouse.up()
  }
  await drag()
  await expect(undo).toBeDisabled() // Nothing is drawn before a tool is chosen
  for (const tool of ['line', 'scribble']) {
    await round.getByRole('button', { name: `Draw: ${tool}` }).click()
    await drag()
  }
  await undo.click()
  await expect(undo).toBeEnabled()
  await undo.click()
  await expect(undo).toBeDisabled()

  // Quick loops that end where they began, faster than the browser reports each movement
  const { x, y } = (await chart.boundingBox())!
  const mouse = await page.context().newCDPSession(page)
  const send = (
    type: 'mousePressed' | 'mouseMoved' | 'mouseReleased',
    angle: number,
    left: number,
  ) =>
    mouse.send('Input.dispatchMouseEvent', {
      type,
      x: left + 15 * Math.sin(angle),
      y: y + 100 - 15 * Math.cos(angle),
      button: type === 'mouseMoved' ? 'none' : 'left',
      buttons: type === 'mouseReleased' ? 0 : 1,
      clickCount: 1,
    })
  const loops = [60, 100, 140, 180, 220]
  await Promise.all(
    loops.flatMap((left) => [
      send('mousePressed', 0, x + left),
      ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => send('mouseMoved', (i * Math.PI) / 4, x + left)),
      send('mouseReleased', 0, x + left),
    ]),
  )
  for (let left = loops.length; left > 0; left--) await undo.click()
  await expect(undo).toBeDisabled()

  await page.reload()
  await expect(round.getByRole('radio', { name: 'Heikin-Ashi' })).toBeChecked()
  await expect(round.getByRole('button', { name: 'Indicators (1)' })).toBeVisible()
})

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
