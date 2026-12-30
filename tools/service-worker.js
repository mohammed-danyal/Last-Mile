// The build prepends a content version and integrity value for each local asset.
const prefix = 'last-mile-boston-'
const cacheName = prefix + version
const requestFor = path => new Request(new URL(path,self.location.origin), {
  cache:'reload', integrity:integrity[path],
})

// addAll is atomic. A failed update must not replace a working version.
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>
    cache.addAll(Object.keys(integrity).map(requestFor))))
})

// The default waiting lifecycle keeps the old version until its tabs close.
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys = await caches.keys()
    await Promise.all(keys.filter(k=>k.startsWith(prefix) && k!==cacheName).map(k=>caches.delete(k)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch',event=>{
  const { request } = event
  const url = new URL(request.url)
  const path = url.pathname==='/' ? '/index.html' : url.pathname
  if (request.method!=='GET' || url.origin!==self.location.origin || !Object.hasOwn(integrity,path)) return
  event.respondWith((async()=>{
    const cache = await caches.open(cacheName)
    const cached = await cache.match(path)
    const repair = url.searchParams.get('repair')==='1' && path.startsWith('/data/')
    if (cached && !repair) return cached
    // Never persist a failed repair or an asset belonging to another version.
    const response = await fetch(requestFor(path))
    if (response.ok) await cache.put(path,response.clone())
    return response
  })())
})
