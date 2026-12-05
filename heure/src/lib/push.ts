import { useCallback, useEffect, useState } from 'react'
import { getSyncKey } from './sync'

export const LEADS = [0, 10, 15, 30, 60] as const
export type Lead = (typeof LEADS)[number]
export type PushStatus = 'unsupported' | 'needs-install' | 'needs-sync' | 'denied' | 'off' | 'on'

const PKEY = 'heure.push'

export const isIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1)
export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

function readLead(): Lead {
  try { const l = JSON.parse(localStorage.getItem(PKEY) || '{}').lead; if (LEADS.includes(l)) return l } catch { /* */ }
  return 15
}
const writeLead = (lead: Lead) => { try { localStorage.setItem(PKEY, JSON.stringify({ lead })) } catch { /* */ } }

function b64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'))
  const out = new Uint8Array(new ArrayBuffer(s.length))
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i)
  return out
}

async function api(method: 'GET' | 'POST' | 'DELETE', body?: unknown) {
  const key = getSyncKey()
  if (!key) throw new Error('no_key')
  const r = await fetch('/api/push', {
    method, cache: 'no-store',
    headers: { authorization: `Bearer ${key}`, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error('http_' + r.status), { status: r.status, data })
  return data
}

async function currentSub(): Promise<PushSubscription | null> {
  if (!supported()) return null
  const reg = await navigator.serviceWorker.getRegistration()
  return (await reg?.pushManager.getSubscription()) ?? null
}

/** Rappels : abonnement Web Push de cet appareil + délai « Me prévenir X min avant ». */
export function usePush(syncConnected: boolean) {
  const [lead, setLeadState] = useState<Lead>(readLead)
  const [subscribed, setSubscribed] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => { currentSub().then((s) => setSubscribed(!!s)).catch(() => {}) }, [])

  let status: PushStatus
  if (isIOS() && !isStandalone()) status = 'needs-install'
  else if (!supported()) status = 'unsupported'
  else if (Notification.permission === 'denied') status = 'denied'
  else if (!syncConnected) status = 'needs-sync'
  else status = subscribed ? 'on' : 'off'

  /** À appeler directement depuis un tap (iOS l'exige pour la permission). Retourne une erreur ou null. */
  const enable = useCallback(async (): Promise<string | null> => {
    const perm = await Notification.requestPermission()
    if (perm !== 'granted') return 'Notifications refusées. Autorise-les dans Réglages › Notifications › HEURE.'
    setBusy(true)
    try {
      const { publicKey } = await api('GET')
      const reg = await navigator.serviceWorker.ready
      const sub = (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) }))
      await api('POST', { subscription: sub.toJSON(), lead, test: true })
      setSubscribed(true)
      return null
    } catch (e) {
      const st = (e as { status?: number }).status
      return st === 401 ? 'Clé de synchro refusée.' : st === 503 ? "Les rappels ne sont pas encore configurés sur le serveur." : 'Activation impossible. Vérifie ta connexion et réessaie.'
    } finally {
      setBusy(false)
    }
  }, [lead])

  const disable = useCallback(async (): Promise<string | null> => {
    setBusy(true)
    try {
      const sub = await currentSub()
      if (sub) { await api('DELETE', { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe() }
      setSubscribed(false)
      return null
    } catch {
      return 'Désactivation impossible. Réessaie.'
    } finally {
      setBusy(false)
    }
  }, [])

  const setLead = useCallback(async (l: Lead): Promise<string | null> => {
    setLeadState(l)
    writeLead(l)
    if (!subscribed) return null
    try { await api('POST', { lead: l }); return null } catch { return "Délai enregistré ici, mais pas encore sur le serveur. Réessaie avec du réseau." }
  }, [subscribed])

  return { status, lead, busy, enable, disable, setLead }
}
