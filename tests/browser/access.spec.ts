import { expect, test, type Locator, type Page } from '@playwright/test'

async function tabTo(page: Page, target: Locator) {
  for (let step=0; step<45; step++) {
    await page.keyboard.press('Tab')
    if (await target.evaluate(e=>document.activeElement===e)) {
      await expect(target).toBeInViewport()
      expect(await target.evaluate(el=>{
        const style = getComputedStyle(el)
        return el.matches(':focus-visible') && style.outlineStyle!=='none' &&
          parseFloat(style.outlineWidth)>=2
      })).toBe(true)
      return
    }
  }
  throw Error('Unreachable by Tab: '+target)
}

test('keyboard focus survives dialogs, preview, apply and undo with the map hidden',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/?demo')
  await page.addStyleTag({content:'.map { display:none !important }'})
  const button = (name:string)=>page.getByRole('button',{name,exact:true})
  const enter = ()=>page.keyboard.press('Enter')
  await expect(page.getByRole('status')).toContainText('9/16')
  await tabTo(page,button('Journey settings'))
  await enter()
  await expect(button('Cancel')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(button('Journey settings')).toBeFocused()
  await tabTo(page,button('Compare agendas'))
  await enter()
  await tabTo(page,button('Edit agenda'))
  await enter()
  await expect(button('Cancel')).toBeFocused()
  await enter()
  await expect(button('Edit agenda')).toBeFocused()
  await tabTo(page,button('List'))
  await enter()
  await expect(page.locator('.destinations button')).toHaveCount(16)
  await tabTo(page,page.getByRole('slider'))
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Shift+Tab')
  await expect(button('Return to agenda')).toBeFocused()
  await enter()
  await expect(page.getByRole('slider')).toBeFocused()
  await tabTo(page,page.getByRole('button',{name:/^Braintree/}))
  await enter()
  await expect(page.locator('.journey')).toContainText('204 s required · 276 s spare')
  await tabTo(page,button('Apply proposed agenda'))
  await enter()
  const heading = page.getByRole('heading',{name:/^Run sheet/})
  await expect(heading).toBeFocused()
  await expect(page.getByRole('status')).toHaveText('13/16 → 13/16')
  await tabTo(page,button('Undo applied agenda'))
  await enter()
  await expect(heading).toBeFocused()
  await expect(page.getByRole('status')).toHaveText('9/16 → 13/16')
  expect(await page.evaluate(()=>document.getAnimations().length)).toBe(0)
})

test('comparison and dialogs reflow on narrow screens and with enlarged text',async({page})=>{
  await page.goto('/?demo')
  await page.getByText('Compare agendas').click()
  await page.getByRole('button',{name:/Simulate .10 min/}).click()
  await page.getByText('List',{exact:true}).click()
  for (const width of [320,375,1024]) {
    await page.setViewportSize({width,height:812})
    for (const percent of [100,200]) {
      await page.evaluate(n=>{ document.documentElement.style.fontSize=n+'%' },percent)
      const overflow = await page.evaluate(()=>[
        document.documentElement,
        ...document.querySelectorAll('.sheet,.desk,.delays,.destinations button,.title,.journey,.timeline')
      ].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className||el.tagName))
      expect(overflow, width+' px at '+percent+'%').toEqual([])
      for (const name of ['Edit agenda','Journey settings']) {
        const open = page.getByRole('button',{name,exact:true})
        await open.press('Enter')
        const modal = page.getByRole('dialog')
        await expect(modal).toBeVisible()
        expect(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true)
        await page.keyboard.press('Escape')
        await expect(open).toBeFocused()
      }
    }
  }
})

test('rapid slider changes keep list, details and map on the same minute',async({page})=>{
  await page.goto('/?demo')
  await page.getByText('Compare agendas').click()
  await page.getByText('List',{exact:true}).click()
  const slider = page.getByRole('slider')
  await slider.focus()
  await page.keyboard.down('ArrowRight')
  for(let i=0;i<8;i++) await page.keyboard.down('ArrowRight')
  await page.keyboard.up('ArrowRight')
  await expect(slider).toHaveAttribute('aria-valuetext','8:59 PM')
  await expect(page.locator('.journey')).toContainText('by 1 min')
  await expect(page.locator('.station-header h2')).toContainText('12 of 16')
  await slider.press('ArrowLeft')
  await expect(page.getByRole('button',{name:/^Stoughton.*Tight/})).toBeVisible()
  await page.getByText('Map',{exact:true}).click()
  await expect(page.getByRole('button',{name:'Stoughton, Tight'})).toBeVisible()
  await expect(page.locator('.journey')).toContainText('0 min before boarding')
})
