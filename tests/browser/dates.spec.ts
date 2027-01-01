import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

const wed = '2027-01-13'
const sat = '2027-01-16'
const date = (page:Page)=>page.getByRole('combobox',{name:/Event date/})
const origin = (page:Page)=>page.getByRole('combobox',{name:'Boarding station'})

async function editDate(page:Page, day:string) {
  await page.getByText('Edit event & location').click()
  await date(page).selectOption(day)
  await page.getByText('Save changes').click()
}

async function fillEvent(page:Page, late=false) {
  await page.getByLabel('Event name').fill('Winter recital')
  await page.getByLabel('Venue name').fill('Music hall')
  await date(page).selectOption(sat)
  await origin(page).selectOption({label:'Ruggles'})
  await page.getByLabel('Booking starts').fill(late?'22:10':'20:00')
  async function add(title:string, length:string, required:boolean) {
    await page.getByText('+ Add activity').click()
    const block = page.locator('fieldset').last()
    await block.getByLabel('Name').fill(title)
    await block.getByLabel('Minutes').fill(length)
    if (required) await block.getByLabel('Required').check()
  }
  await add('Doors','10',true)
  await page.getByLabel('Fixed start').fill(late?'22:10':'20:00')
  if (!late) await add('Reception','30',false)
  await add('Recital','40',true)
  await page.getByLabel('Minutes to board').fill(late?'30':'10')
  await page.getByLabel('Extra transfer min').fill('0')
  await page.getByLabel('Arrive by').fill(late?'00:24':'22:15')
  for(const name of late?['Canton Junction']:['Stoughton','Needham Heights','Braintree'])
    await page.getByRole('checkbox',{name}).check()
}

test('a custom agenda keeps its constraints and destinations across dates, with fresh results and copy',async({page})=>{
  const errors:string[] = []
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}))
  await page.goto('/')
  await expect(date(page).locator('option')).toHaveCount(3)
  await expect(page.getByText(/Other dates are unavailable/)).toBeVisible()
  await fillEvent(page)
  for (const day of [wed,sat]) {
    await date(page).selectOption(day)
    await expect(origin(page)).toBeEnabled()
    await expect(origin(page)).toHaveValue('place-rugg')
    await expect(page.locator('.choices input:checked')).toHaveCount(3)
    await expect(page.getByLabel('Fixed start').first()).toHaveValue('20:00')
    await expect(page.getByLabel('Extra transfer min')).toHaveValue('0')
  }
  await page.getByText('Plan event').click()
  const score = page.getByRole('status')
  const text = page.getByLabel('Run sheet to copy')
  await expect(score).toHaveText('0/3 → 1/3')
  await page.getByText('Compare agendas').click()
  await expect(page.locator('.journey')).toContainText('No eligible departure')
  await expect(page.locator('.journey')).toContainText('This station is covered')
  await page.getByRole('button',{name:'Needham Heights, Misses deadline'}).click()
  await expect(page.locator('.journey')).toContainText('Train 6815')
  await page.getByText('Copy run sheet').click()
  await expect(text).toHaveValue(/Winter recital · 2027-01-16/)
  await editDate(page,wed)
  await expect(text).toHaveCount(0)
  await expect(page.locator('time')).toHaveText('January 13, 2027')
  await expect(score).toHaveText('0/3 → 3/3')
  await expect(page.locator('.journey')).toContainText('Train 6429')
  await expect(page.locator('.station')).toHaveCount(3)
  await page.getByText('Apply proposed agenda').click()
  await editDate(page,sat)
  await page.getByText('Undo applied agenda').click()
  await expect(page.locator('time')).toHaveText('January 16, 2027')
  await expect(score).toHaveText('0/3 → 1/3')
  await page.getByText('Journey settings').click()
  await expect(page.getByRole('dialog')).toContainText('January 16, 2027')
  await page.getByText('Cancel').click()
  await page.getByText('Edit agenda').click()
  await expect(page.getByLabel('Fixed start').first()).toHaveValue('20:00')
  await page.getByText('Cancel').click()
  expect(errors).toEqual([])
})

test.describe('schedule responses before offline installation',()=>{
  test.use({serviceWorkers:'block'})
  test('switching back during a pending request keeps only the selected schedule',async({page})=>{
    let resume!:()=>void
    const gate = new Promise<void>(resolve=>{resume=resolve})
    await page.route('**/2027-01-16/rides.json',async route=>{
      await gate
      await route.continue()
    })
    await page.goto('/?demo')
    await page.getByText('Compare agendas').click()
    const pending = page.waitForRequest('**/2027-01-16/rides.json')
    await editDate(page,sat)
    await pending
    try {
      await expect(page.getByRole('status')).toHaveText('Checking…')
      await expect(page.locator('.station,.journey,.compare,.copy')).toHaveCount(0)
      await editDate(page,wed)
      await expect(page.getByRole('status')).toHaveText('9/16 → 13/16')
    } finally {
      resume()
    }
    await page.getByText('Journey settings').click()
    await expect(page.getByRole('dialog')).toContainText('January 13, 2027')
    await page.getByText('Cancel').click()
    await expect(page.locator('.journey')).toContainText('Train 6329')
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('missing and substituted Saturday files cannot leave a Wednesday result or copy',async({page})=>{
    let fault = 'missing'
    await page.route('**/data/2027-01-16/**',route=>{
      const name = new URL(route.request().url()).pathname.split('/').at(-1)!
      if (fault==='missing' && name==='manifest.json') return route.fulfill({status:404,body:''})
      if (fault===name) return route.fulfill({body:readFileSync('public/data/'+name)})
      return route.continue()
    })
    await page.goto('/?demo')
    await page.getByText('Compare agendas').click()
    await expect(page.getByText('Copy run sheet')).toBeVisible()
    await editDate(page,sat)
    for (const next of ['manifest.json','rides.json','ok']) {
      await expect(page.getByRole('alert')).toContainText('January 16, 2027')
      await expect(page.locator('.station,.journey,.compare,.copy')).toHaveCount(0)
      await expect(page.getByRole('status')).toHaveText('Unavailable')
      fault=next
      const response = page.waitForResponse(r=>r.url().includes('/2027-01-16/'+next+'?repair=1') ||
        (next==='ok' && r.url().includes('/2027-01-16/rides.json?repair=1')))
      await page.getByText('Retry schedule').click()
      await response
    }
    await expect(page.getByRole('status')).toHaveText('8/16 → 9/16')
    await page.getByText('Reset example').click()
    await expect(page.getByRole('status')).toHaveText('9/16 → 13/16')
    await expect(page.locator('time')).toHaveText('January 13, 2027')
  })
})

test('production caches both dates from blank and keeps Saturday midnight times offline',async({page,context},info)=>{
  test.skip(!info.project.name.startsWith('preview'),'Production service worker only')
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}))
  await page.goto('/')
  await page.locator('.source summary').click()
  await expect(page.getByText(/Available offline/)).toBeVisible()
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await page.reload()
  await fillEvent(page,true)
  await page.getByText('Plan event').click()
  const score = page.getByRole('status')
  await expect(score).toHaveText('1/1 → 1/1')
  await expect(page.locator('.journey')).toContainText('12:03 AM +1')
  await expect(page.locator('.journey')).toContainText('Train 6519')
  await page.getByText('Copy run sheet').click()
  await expect(page.getByLabel('Run sheet to copy')).toHaveValue(/2027-01-16[^]*Arrive by 12:24 AM \+1/)
  await editDate(page,wed)
  await expect(score).toHaveText('0/1 → 0/1')
  await expect(page.locator('.journey')).toContainText('Train 6041')
  await expect(page.locator('.journey')).toContainText('arrives 12:25 AM +1')
  await page.getByText('Copy run sheet').click()
  await expect(page.getByLabel('Run sheet to copy')).toHaveValue(/2027-01-13[^]*Arrive by 12:24 AM \+1/)
  await editDate(page,sat)
  await expect(score).toHaveText('1/1 → 1/1')
})
