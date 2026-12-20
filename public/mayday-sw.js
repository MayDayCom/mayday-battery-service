self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

self.addEventListener('push', event => {
  event.waitUntil(self.registration.showNotification('배터리스트 메이데이', {
    body: '배터리 수리 의뢰 목록을 확인하세요.',
    tag: 'mayday-inbox-' + crypto.randomUUID()
  }))
})
self.addEventListener('notificationclick', event => {
  event.notification.close()
  const url = self.registration.scope + '#admin'
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({type: 'window', includeUncontrolled: true})
    const existing = windows.find(w => w.url === url)
    return existing ? existing.focus() : self.clients.openWindow(url)
  })())
})
