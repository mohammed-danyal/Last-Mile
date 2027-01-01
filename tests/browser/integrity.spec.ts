import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { once } from 'node:events'

test('missing, wrong-day and damaged schedules fail closed, then retry keeps edits',async({page})=>{
  let fault = 'missing'
  await page.route(/\/data\/\w+\.json/,async route=>{
    const manifest = new URL(route.request().url()).pathname.endsWith('manifest.json')
    if (manifest && fault==='missing') return route.fulfill({status:404,body:''})
    if ((manifest && fault==='date') || (!manifest && fault==='rides')) {
      const json = JSON.parse(readFileSync(manifest?'public/data/manifest.json':'public/data/rides.json','utf8'))
      if (manifest) json.date='2027-01-14'
      else json.rides.shift()
      return route.fulfill({json})
    }
    return route.continue()
  })
  await page.goto('/?demo')
  const alert = page.getByRole('alert')
  const retry = page.getByText('Retry schedule')
  await expect(alert).toContainText('Schedule unavailable')
  await page.getByText('Edit agenda').click()
  await page.getByLabel('Name',{exact:true}).first().fill('Opening')
  await page.getByText('Save changes').click()
  for (const next of ['date','rides','valid']) {
    await expect(page.getByText('Compare agendas')).toBeDisabled()
    await expect(page.locator('.station')).toHaveCount(0)
    await expect(page.getByText('Copy run sheet')).toHaveCount(0)
    fault = next
    const received = page.waitForResponse(r=>new URL(r.url()).pathname.endsWith((next==='date'?'manifest':'rides')+'.json'))
    await retry.click()
    await received
    if (next!=='valid') await expect(alert).toContainText('Schedule unavailable')
  }
  await expect(page.getByRole('status')).toHaveText('9/16 → 13/16')
  await expect(page.getByText('Opening')).toBeVisible()
  await expect(alert).toHaveCount(0)
})

test('a worker failure removes stale comparisons and copy until recovery',async({page})=>{
  await page.addInitScript(()=>{
    const post = Worker.prototype.postMessage
    Worker.prototype.postMessage = function(message) {
      if (message.id===2) this.dispatchEvent(new Event('messageerror'))
      else post.call(this,message,{})
    }
  })
  await page.goto('/?demo')
  await page.getByText('Compare agendas').click()
  await expect(page.getByText('Copy run sheet')).toBeVisible()
  await page.getByText('Journey settings').click()
  await page.getByLabel('Minutes to board').fill('20')
  await page.getByText('Save changes').click()
  await expect(page.getByRole('alert')).toContainText('Calculation unavailable')
  await expect(page.getByText('Copy run sheet')).toHaveCount(0)
  await expect(page.locator('.station')).toHaveCount(0)
  await page.getByText('Retry schedule').click()
  await expect(page.locator('.station-header h2')).toContainText('Proposed · 12 of 16')
  await expect(page.getByText('Copy run sheet')).toBeEnabled()
})

test('production repairs damaged cache and runs the complete comparison offline',async({page,context,baseURL},info)=>{
  test.skip(!info.project.name.startsWith('preview'),'Service worker runs in production only')
  const outside:string[] = []
  await context.route('**/*',route=>{
    if (new URL(route.request().url()).origin===baseURL) return route.continue()
    outside.push(route.request().url())
    return route.abort()
  })
  await page.goto('/?demo')
  await page.locator('summary').first().click()
  await expect(page.getByText(/Available offline/)).toBeVisible()
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await page.evaluate(async()=>{
    const name = (await caches.keys()).find(k=>k.startsWith('last-mile-boston-'))!
    await (await caches.open(name)).put('/data/rides.json',new Response('{}'))
  })
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Schedule unavailable')
  await page.getByText('Retry schedule').click()
  await expect(page.getByRole('status')).toHaveText('9/16 → 13/16')
  await context.setOffline(true)
  await page.reload()
  await page.getByText('Compare agendas').click()
  await page.getByText('List',{exact:true}).click()
  await page.getByRole('button',{name:/Braintree/}).click()
  await expect(page.getByText(/204 s required · 276 s spare/)).toBeVisible()
  await page.getByRole('button',{name:/Simulate .10 min/}).click()
  await expect(page.getByRole('status')).toHaveText('8/16 → 12/16')
  await page.getByText('Apply proposed agenda').click()
  await expect(page.getByText('Copy run sheet')).toBeEnabled()
  await page.getByText('Undo applied agenda').click()
  await expect(page.getByRole('status')).toHaveText('9/16 → 13/16')
  expect(outside).toEqual([])
})

test('a broken upgrade preserves the working cache and a good upgrade retires it',async({page,context},info)=>{
  test.skip(!info.project.name.startsWith('preview'),'Production service worker only')
  // Serve the built worker on an isolated loopback origin without modifying dist.
  const worker = readFileSync('dist/sw.js','utf8')
  let release = 'first'
  const server = createServer((req,res)=>{
    const path = req.url!
    res.setHeader('Cache-Control','no-store')
    if (path==='/') return res.end('Local update check')
    if (path==='/sw.js') {
      res.setHeader('Content-Type','application/javascript')
      return res.end(worker.replace(/^const version = .*/, 'const version = "'+release+'"'))
    }
    if ((path==='/data/2027-01-16/rides.json' && release==='brokenSaturday') ||
        (path==='/data/rides.json' && release==='broken')) return res.end('damaged')
    if (/^\/(index\.html|(?:data(?:\/2027-01-16)?|assets)\/[\w.-]+)$/.test(path)) return res.end(readFileSync('dist'+path))
    res.writeHead(404).end()
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  try {
    const address = server.address()
    if (!address || typeof address==='string') throw Error('Expected local test port')
    const origin = 'http://127.0.0.1:'+address.port
    await page.goto(origin)
    await page.evaluate(async()=>{
      await caches.open('unrelated')
      await navigator.serviceWorker.register('/sw.js')
      await navigator.serviceWorker.ready
    })
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
    const upgrade = ()=>page.evaluate(async()=>{
      const registration = await navigator.serviceWorker.ready
      const result = new Promise<string>(resolve=>registration.addEventListener('updatefound',()=>{
        const sw = registration.installing!
        sw.addEventListener('statechange',()=>{
          if (sw.state==='installed'||sw.state==='redundant') resolve(sw.state)
        })
      },{once:true}))
      await registration.update()
      return result
    })
    release='broken'
    expect(await upgrade()).toBe('redundant')
    expect(await page.evaluate(async()=>(await (await fetch('/data/rides.json')).json()).rides.length)).toBe(1868)
    release='brokenSaturday'
    expect(await upgrade()).toBe('redundant')
    expect(await page.evaluate(async()=>(await (await fetch('/data/2027-01-16/rides.json')).json()).rides.length)).toBe(1393)
    release='second'
    expect(await upgrade()).toBe('installed')
    await page.close()
    const fresh = await context.newPage()
    await fresh.goto(origin)
    await expect.poll(()=>fresh.evaluate(async()=>(await caches.keys()).sort()))
      .toEqual(['last-mile-boston-second','unrelated'])
  } finally {
    server.close()
    server.closeAllConnections()
  }
})
