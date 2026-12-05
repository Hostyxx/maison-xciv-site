import { useCallback, useEffect, useRef, useState } from 'react'
import { norm, type State } from './model'

/**
 * Synchro « hors ligne d'abord » :
 * - l'état vit dans localStorage (heure.v1), l'app marche sans réseau ;
 * - chaque modification est horodatée et envoyée 700 ms plus tard ;
 * - au démarrage, au retour du réseau et au retour sur l'app, on récupère la version serveur ;
 * - la version la plus récente gagne.
 */

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'offline' | 'badkey' | 'unconfigured'

type Meta = { key: string | null; at: number; dirty: boolean; lastSync: number }
const MKEY = 'heure.sync'
const API = '/api/data'

function readMeta(): Meta {
  try {
    const m = JSON.parse(localStorage.getItem(MKEY) || 'null')
    if (m && typeof m === 'object') {
      return { key: typeof m.key === 'string' && m.key ? m.key : null, at: Number(m.at) || 0, dirty: !!m.dirty, lastSync: Number(m.lastSync) || 0 }
    }
  } catch { /* illisible */ }
  return { key: null, at: 0, dirty: false, lastSync: 0 }
}
function writeMeta(m: Meta) {
  try { localStorage.setItem(MKEY, JSON.stringify(m)) } catch { /* plein / privé */ }
}

/** Clé de synchro de cet appareil (null si non connecté). */
export const getSyncKey = () => readMeta().key

type Remote = { state: State | null; at: number }
class HttpError extends Error { constructor(public status: number, public body?: unknown) { super('HTTP ' + status) } }

async function call(method: 'GET' | 'PUT', key: string, body?: unknown): Promise<unknown> {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), 10_000)
  try {
    const r = await fetch(API, {
      method,
      headers: { authorization: `Bearer ${key}`, ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      signal: ctl.signal,
    })
    const data = await r.json().catch(() => null)
    if (!r.ok) throw new HttpError(r.status, data)
    return data
  } finally {
    clearTimeout(t)
  }
}

const statusOf = (e: unknown): SyncStatus =>
  e instanceof HttpError ? (e.status === 401 ? 'badkey' : e.status === 503 ? 'unconfigured' : 'offline') : 'offline'

export function useSync(S: State, adopt: (s: State) => void) {
  const meta = useRef<Meta>(readMeta())
  const [status, setStatus] = useState<SyncStatus>(meta.current.key ? 'syncing' : 'local')
  const [lastSync, setLastSync] = useState(meta.current.lastSync)
  const latest = useRef(S)
  latest.current = S
  const pending = useRef(false)
  const timer = useRef(0)
  const busy = useRef(false)

  const save = (patch: Partial<Meta>) => { meta.current = { ...meta.current, ...patch }; writeMeta(meta.current) }
  const done = () => { const now = Date.now(); save({ lastSync: now }); setLastSync(now); setStatus('synced') }

  const adoptRemote = useCallback((r: Remote) => {
    if (!r.state) return
    adopt(norm(r.state))
    save({ at: r.at, dirty: false })
  }, [adopt])

  /** Envoie l'état local ; si le serveur a plus récent, on le prend. */
  const push = useCallback(async () => {
    const key = meta.current.key
    if (!key || busy.current) return
    if (!navigator.onLine) return setStatus('offline')
    busy.current = true
    setStatus('syncing')
    let ok = false
    try {
      if (!meta.current.at) save({ at: Date.now() })
      const at = meta.current.at
      await call('PUT', key, { state: latest.current, at })
      // Une modification a pu arriver pendant l'envoi : on ne la marque pas comme envoyée.
      if (meta.current.at === at) save({ dirty: false })
      ok = true
      done()
    } catch (e) {
      if (e instanceof HttpError && e.status === 409) { adoptRemote(e.body as Remote); ok = true; done() }
      else setStatus(statusOf(e))
    } finally {
      busy.current = false
      if (ok && meta.current.dirty && meta.current.key && navigator.onLine) {
        // Modifié pendant l'envoi : on renvoie.
        clearTimeout(timer.current)
        timer.current = window.setTimeout(() => void push(), 700)
      }
    }
  }, [adoptRemote])

  /** Récupère la version serveur et réconcilie. */
  const pull = useCallback(async (preferServer = false) => {
    const key = meta.current.key
    if (!key) return
    if (!navigator.onLine) return setStatus('offline')
    setStatus('syncing')
    try {
      const r = (await call('GET', key)) as Remote
      if (r.state && (preferServer || (r.at > meta.current.at && !meta.current.dirty))) { adoptRemote(r); done() }
      else if (!r.state || meta.current.dirty || meta.current.at > r.at) await push()
      else done()
    } catch (e) {
      setStatus(statusOf(e))
    }
  }, [adoptRemote, push])

  /** À appeler après chaque modification faite par l'utilisateur. */
  const touch = useCallback(() => {
    save({ at: Date.now(), dirty: true })
    pending.current = true
  }, [])

  // Envoi différé une fois le nouvel état rendu
  useEffect(() => {
    if (!pending.current) return
    pending.current = false
    if (!meta.current.key) return
    clearTimeout(timer.current)
    setStatus(navigator.onLine ? 'syncing' : 'offline')
    timer.current = window.setTimeout(() => void push(), 700)
  }, [S, push])

  // Démarrage, retour du réseau, retour sur l'app
  useEffect(() => {
    void pull()
    const online = () => void pull()
    const offline = () => { if (meta.current.key) setStatus('offline') }
    const vis = () => { if (!document.hidden) void pull() }
    window.addEventListener('online', online)
    window.addEventListener('offline', offline)
    document.addEventListener('visibilitychange', vis)
    return () => {
      window.removeEventListener('online', online)
      window.removeEventListener('offline', offline)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [pull])

  /** Connecte cet appareil. Retourne un message d'erreur, ou null. */
  const connect = useCallback(async (key: string): Promise<string | null> => {
    const k = key.trim()
    if (!k) return 'Entre ta clé.'
    if (!navigator.onLine) return 'Pas de connexion. Réessaie quand le réseau revient.'
    try {
      const r = (await call('GET', k)) as Remote
      save({ key: k })
      // Premier branchement : la version du serveur prime sur l'exemple local.
      if (r.state) { adoptRemote(r); done() }
      else { save({ at: meta.current.at || Date.now(), dirty: true }); await push() }
      return null
    } catch (e) {
      const s = statusOf(e)
      return s === 'badkey' ? 'Clé refusée.' : s === 'unconfigured' ? "La synchro n'est pas encore configurée sur le serveur." : 'Pas de connexion. Réessaie quand le réseau revient.'
    }
  }, [adoptRemote, push])

  const disconnect = useCallback(() => {
    clearTimeout(timer.current)
    save({ key: null, dirty: false })
    setStatus('local')
  }, [])

  return { status, lastSync, connected: !!meta.current.key, connect, disconnect, touch }
}
