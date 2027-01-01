// Run after npm run build. This uses the production page and existing Chrome.
import os from 'node:os'
import { chromium, expect } from '@playwright/test'
import { preview } from 'vite'

const viewport = { width:1280, height:800 }
const server = await preview({preview:{host:'127.0.0.1',port:4173,strictPort:true}})
const browser = await chromium.launch({channel:'chrome'})
const results = {}

function summarize(label, samples) {
  const sorted = samples.slice().sort((a,b)=>a-b)
  const rank = p=>sorted[Math.ceil(p*sorted.length)-1]
  results[label] = {n:samples.length, median:rank(.50), p95:rank(.95), max:rank(1), samples}
}

async function openPage() {
  const page = await browser.newPage({viewport})
  await page.addInitScript(()=>{
    // The second frame after the expected DOM change allows a paint opportunity.
    // Both timestamps come from the page, excluding automation round trips.
    window.measureUntil = (match,start=performance.now()) => new Promise((resolve,reject)=>{
      const timer = setTimeout(()=>{observer.disconnect();reject(Error('No matching result'))},10000)
      const observer = new MutationObserver(()=>{
        if (!match()) return
        observer.disconnect()
        clearTimeout(timer)
        requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(
          Math.round((performance.now()-start)*10)/10)))
      })
      observer.observe(document,{subtree:true,childList:true,characterData:true,attributes:true})
    })
    window.loaded = window.measureUntil(
      ()=>document.querySelector('.score')?.textContent==='9/16 → 13/16',0)
  })
  await page.goto('http://127.0.0.1:4173/?demo')
  return page
}

async function measureSlider(page) {
  const slider = page.getByRole('slider')
  await slider.focus()
  await page.evaluate(()=>{
    const input = document.querySelector('#release')
    input.addEventListener('input',()=>{
      const value = +input.value
      const stamp = Math.floor(value/60)%12 + ':' + String(value%60).padStart(2,'0') + ' PM'
      window.latest = window.measureUntil(()=>input.getAttribute('aria-valuetext')===stamp &&
        document.querySelector('.station-header h2').textContent.startsWith('Preview'))
    },{capture:true})
  })
  const samples = []
  for (let i=0;i<60;i++) {
    await page.keyboard.press('ArrowRight')
    samples.push(await page.evaluate(()=>window.latest))
  }
  await expect(slider).toHaveAttribute('aria-valuetext','9:50 PM')
  await page.getByText('Return to agenda').click()
  return samples
}

async function measureEight(page) {
  await page.getByText('Edit agenda').click()
  const modal = page.getByRole('dialog')
  for (let i=0;i<2;i++) await modal.getByText('Unlock').first().click()
  for (const details of await modal.locator('details').all()) {
    await details.locator('summary').click()
    for (const box of await details.locator('input:checked').all()) await box.uncheck()
  }
  for (let i=0;i<3;i++) await modal.getByText('+ Add activity').click()
  await modal.getByLabel('Booking ends').fill('21:35')
  const samples = []
  for (let i=0;i<30;i++) {
    if (i) await page.getByText('Edit agenda').click()
    const title = 'Opening '+(i+1)
    await modal.getByLabel('Name',{exact:true}).first().fill(title)
    await page.evaluate(title=>{
      document.querySelector('dialog form').addEventListener('submit',()=>{
        window.latest = window.measureUntil(()=>
          document.querySelector('tbody th')?.textContent.trim()===title &&
          document.querySelector('.change small')?.textContent.startsWith('40320 valid orders') &&
          document.querySelectorAll('.station').length===16)
      },{once:true,capture:true})
    },title)
    await modal.getByText('Save changes').click()
    samples.push(await page.evaluate(()=>window.latest))
  }
  return samples
}

try {
  const cold = []
  for (let i=0;i<10;i++) {
    const page = await openPage()
    cold.push(await page.evaluate(()=>window.loaded))
    await page.close()
  }
  summarize('freshContext',cold)
  for (const factor of [1,4]) {
    const page = await openPage()
    await page.evaluate(()=>window.loaded)
    const session = await page.context().newCDPSession(page)
    await session.send('Emulation.setCPUThrottlingRate',{rate:factor})
    await page.getByText('Compare agendas').click()
    summarize('map'+factor,await measureSlider(page))
    await page.getByText('List',{exact:true}).click()
    summarize('list'+factor,await measureSlider(page))
    await page.getByText('Reset example').click()
    summarize('eight'+factor,await measureEight(page))
    await page.close()
  }
  console.log(JSON.stringify({
    platform:os.version(),cpu:os.cpus()[0].model,logicalCPUs:os.cpus().length,
    memoryGiB:Math.round(os.totalmem()/2**30),chrome:browser.version(),viewport,
    units:'ms',results,
  },null,2))
} finally {
  await browser.close()
  await server.close()
}
