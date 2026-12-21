const root = self.registration.scope
const prefix = 'movia-web:' + root + ':'
const current = prefix + '10'
const files = [
  './', 'app.js', 'references.js', 'translation.js', 'discovery.js', 'account.js', 'controls.js', 'auto.js',
  'providers.js', 'style.css', 'logo.svg', 'icons.svg', 'font.woff2',
  'icon192.png', 'icon512.png', 'manifest.webmanifest',
  ...['jas2','city7','cat7','o6','jel2'].map(k => 'media/' + k + '.jpg')
].map(path => new URL(path, root).href)

self.addEventListener('install', event => {
  event.waitUntil(caches.open(current)
    .then(cache => cache.addAll(files.map(url => new Request(url, {cache:'reload'}))))
    .then(() => self.skipWaiting()))
})
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(prefix) && k !== current)
      .map(k => caches.delete(k))))
    .then(() => self.clients.claim()))
})
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(root)) return
  const url = new URL(request.url)
  url.search = ''
  url.hash = ''
  if (url.href === root + 'index.html') url.href = root
  if (!files.includes(url.href)) return
  event.respondWith((async () => {
    const cache = await caches.open(current)
    try {
      const response = await fetch(request)
      if (response.ok && !response.redirected) await cache.put(url.href, response.clone()).catch(() => {})
      if (response.status < 500) return response
      return (await cache.match(url.href)) || response
    } catch (error) {
      const cached = await cache.match(url.href)
      if (cached) return cached
      throw error
    }
  })())
})
