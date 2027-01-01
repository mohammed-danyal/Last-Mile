import { expect, test } from '@playwright/test'

test('stress both agendas without changing the booking', async ({ page }) => {
  await page.goto('/?demo')
  const score = page.getByRole('status')
  await expect(score).toHaveText('9/16 → 13/16')
  await page.getByText('Compare agendas').click()
  await expect(page.getByText(/First proposed loss/)).toContainText('+10 min · Stoughton')
  const conflict = page.getByText(/Room conflict/)
  for (const [delay, original, proposed] of [[5,9,13],[15,8,12],[10,8,12],[0,9,13]] as const) {
    const control = page.getByRole('button', {
      name: `Simulate +${delay} min, original ${original} of 16, proposed ${proposed} of 16`,
    })
    await control.press('Enter')
    await expect(control).toHaveAttribute('aria-pressed','true')
    await expect(score).toHaveText(`${original}/16 → ${proposed}/16`)
    await expect(page.locator('.station-header h2')).toContainText(`Proposed · ${proposed} of 16`)
    await expect(page.locator('dd').last()).toHaveText('9:20 PM')
    if (delay) await expect(conflict).toContainText('by '+delay+' min')
    else await expect(conflict).toHaveCount(0)
    if (delay === 10) {
      await expect(page.getByText(/Missed the 9:08 PM train/)).toContainText('by 2 min')
      await expect(page.getByRole('button',{name:'Stoughton, No eligible departure'})).toBeVisible()
      await expect(page.locator('.overrun')).toContainText('Original · Quincy Center')
      await expect(page.locator('.overrun')).toContainText('Proposed · Stoughton')
      await page.getByRole('slider').press('ArrowLeft')
      await page.getByText('Return to agenda').click()
      await expect(page.getByRole('slider')).toHaveAttribute('aria-valuetext','9:00 PM')
    }
  }
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuetext','8:50 PM')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
