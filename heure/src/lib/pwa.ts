import { registerSW } from 'virtual:pwa-register'

/** Enregistre le service worker et vérifie les mises à jour au retour sur l'app. */
export function setupPWA(): void {
  if (!('serviceWorker' in navigator)) return
  registerSW({
    immediate: true,
    onRegisteredSW(_url, reg) {
      if (!reg) return
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && navigator.onLine) reg.update().catch(() => {})
      })
    },
  })
}
