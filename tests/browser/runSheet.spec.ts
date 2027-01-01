import { expect, test } from '@playwright/test'

test('the run sheet works on first load with only local resources', async ({ page, baseURL }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin === baseURL) return route.continue()
    errors.push(route.request().url())
    return route.abort()
  })
  await page.goto('/?demo')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Wednesday project showcase')
  await expect(page.locator('time')).toHaveText('January 13, 2027')
  await expect(page.getByRole('status')).toContainText(/9\/16.*13\/16/)
  await expect(page.getByRole('row')).toHaveCount(6)
  await expect(page.getByRole('row', { name: /8:40 PM Networking Optional 30 min/ })).toBeVisible()
  await expect(page.locator('dd').filter({hasText:'9:20 PM'})).toHaveCount(2)
  await page.keyboard.press('Tab')
  const clock = page.getByRole('button', { name: '24-hour clock' })
  await expect(clock).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(clock).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('row', { name: /21:10 Awards/ })).toBeVisible()
  await page.locator('summary').first().focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText(/schedule data provided by MassDOT/i)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.reload()
  await expect(clock).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByRole('status')).toContainText('9/16')
  async function activate(name:RegExp) {
    const target = page.getByRole('button',{name}).first()
    for(let i=0;i<40;i++) {
      await page.keyboard.press('Tab')
      if(await target.evaluate(e=>e===document.activeElement)) {
        await page.keyboard.press('Enter')
        return
      }
    }
    throw Error('Keyboard could not reach '+name)
  }
  await activate(/^Compare agendas$/)
  await activate(/^List$/)
  await activate(/^Braintree/)
  await expect(page.getByText(/204 s required · 276 s spare/)).toBeVisible()
  expect(errors).toEqual([])
})

test('compare, inspect and preview independently of the booking', async ({ page }, info) => {
  await page.goto('/?demo')
  await page.getByRole('button',{name:'Compare agendas'}).click()
  await expect(page.getByText('Proposed · 13 of 16 destinations')).toBeVisible()
  await page.screenshot({path:info.outputPath('comparison.png'),fullPage:true})
  const station = page.getByRole('button',{name:'Braintree, Fits'})
  await station.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText(/204 s required · 276 s spare/)).toBeVisible()
  await page.getByRole('slider').press('ArrowRight')
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuetext','8:51 PM')
  await page.getByText('Return to agenda').click()
  await page.getByText('List',{exact:true}).click()
  await page.getByRole('button',{name:/Stoughton/}).click()
  await expect(page.getByText(/Train 6329/)).toBeVisible()
  await page.getByText('Journey settings').click()
  await page.getByLabel('Minutes to board').fill('20')
  await page.getByText('Save changes').click()
  await expect(page.getByText('Proposed · 12 of 16 destinations')).toBeVisible()
  await page.getByText('Edit agenda').click()
  await page.getByLabel('Required',{exact:true}).nth(3).check()
  await page.getByText('Save changes').click()
  await expect(page.getByText(/All activities are required/)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
