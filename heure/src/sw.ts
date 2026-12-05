/// <reference lib="webworker" />
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { clientsClaim } from 'workbox-core'

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<{ url: string; revision: string | null }> }

// Nouvelle version active tout de suite ; la page ouverte garde son code, la suivante prend le nouveau.
self.skipWaiting()
clientsClaim()

// App shell en cache : l'app s'ouvre sans réseau.
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)

// Toute navigation → index.html en cache (sauf API et routes Netlify, jamais mises en cache).
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), {
  denylist: [/^\/api\//, /^\/\.netlify\//],
}))

// ---------- Notifications push ----------
type PushPayload = { title?: string; body?: string; tag?: string }

self.addEventListener('push', (event) => {
  let d: PushPayload = {}
  try { d = event.data?.json() ?? {} } catch { d = { body: event.data?.text() } }
  // iOS exige d'afficher une notification à chaque push reçu.
  event.waitUntil(self.registration.showNotification(d.title || 'HEURE.', {
    body: d.body || '',
    tag: d.tag,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    data: { url: '/' },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const w = wins[0]
    if (w) return w.focus()
    return self.clients.openWindow('/')
  })())
})
