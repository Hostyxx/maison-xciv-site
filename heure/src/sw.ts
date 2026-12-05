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
