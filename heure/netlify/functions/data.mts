import type { Config } from '@netlify/functions'
import { getStore } from '@netlify/blobs'
import { norm, type State } from '../../src/lib/model'
import { checkKey } from '../lib/auth'

type Stored = { state: State; at: number }

const MAX_BODY = 512 * 1024
const MAX_BLOCKS = 2000
const MAX_CATS = 100

const store = () => getStore({ name: 'heure', consistency: 'strong' })

/**
 * GET  /api/data → { state, at } (state null si rien n'est encore enregistré)
 * PUT  /api/data  { state, at } → enregistre si plus récent ; sinon 409 + version serveur
 */
export default async (req: Request) => {
  const denied = checkKey(req)
  if (denied) return denied

  if (req.method === 'GET') {
    const cur = (await store().get('state', { type: 'json' })) as Stored | null
    return Response.json(cur ?? { state: null, at: 0 }, { headers: { 'cache-control': 'no-store' } })
  }

  if (req.method === 'PUT') {
    const raw = await req.text()
    if (raw.length > MAX_BODY) return Response.json({ error: 'too_large' }, { status: 413 })
    let body: { state?: unknown; at?: unknown }
    try { body = JSON.parse(raw) } catch { return Response.json({ error: 'bad_json' }, { status: 400 }) }
    const s = body.state as { blocks?: unknown; cats?: unknown } | undefined
    const at = Number(body.at)
    if (!s || !Array.isArray(s.blocks) || !Number.isFinite(at) || at <= 0) {
      return Response.json({ error: 'bad_request' }, { status: 400 })
    }
    if (s.blocks.length > MAX_BLOCKS || (Array.isArray(s.cats) && s.cats.length > MAX_CATS)) {
      return Response.json({ error: 'too_large' }, { status: 413 })
    }
    // Pas de date dans le futur (horloge d'un appareil déréglée) : on plafonne à maintenant.
    const stamp = Math.min(at, Date.now())
    const cur = (await store().get('state', { type: 'json' })) as Stored | null
    if (cur && cur.at > stamp) return Response.json(cur, { status: 409 })
    const next: Stored = { state: norm(s), at: stamp }
    await store().setJSON('state', next)
    return Response.json({ at: stamp })
  }

  return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, PUT' } })
}

export const config: Config = { path: '/api/data', method: ['GET', 'PUT'] }
