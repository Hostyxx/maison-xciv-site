import type { Config } from '@netlify/functions'
import { checkKey } from '../lib/auth'
import { LEADS, readJSON, writeJSON, type PushConf, type PushSub } from '../lib/store'
import { sendPush } from '../lib/webpush'

const MAX_SUBS = 10
// Seuls les services de push des navigateurs sont acceptés (pas d'URL arbitraire).
const PUSH_HOSTS = [/\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /^android\.googleapis\.com$/, /\.mozilla\.com$/, /\.notify\.windows\.com$/]

function parseSub(v: unknown): PushSub | null {
  const s = v as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | null
  if (!s || typeof s.endpoint !== 'string' || s.endpoint.length > 1000) return null
  let u: URL
  try { u = new URL(s.endpoint) } catch { return null }
  if (u.protocol !== 'https:' || !PUSH_HOSTS.some((r) => r.test(u.hostname))) return null
  const { p256dh, auth } = s.keys ?? {}
  if (typeof p256dh !== 'string' || typeof auth !== 'string' || p256dh.length > 200 || auth.length > 100) return null
  return { endpoint: s.endpoint, keys: { p256dh, auth }, at: Date.now() }
}

/**
 * GET    /api/push → { publicKey, lead, count }
 * POST   /api/push { subscription?, lead?, test? } → abonne cet appareil et/ou change le délai
 * DELETE /api/push { endpoint } → désabonne cet appareil
 */
export default async (req: Request) => {
  const denied = checkKey(req)
  if (denied) return denied
  const conf = await readJSON<PushConf>('push', { lead: 15, subs: [] })

  if (req.method === 'GET') {
    const publicKey = Netlify.env.get('VAPID_PUBLIC_KEY')
    if (!publicKey) return Response.json({ error: 'not_configured' }, { status: 503 })
    return Response.json({ publicKey, lead: conf.lead, count: conf.subs.length }, { headers: { 'cache-control': 'no-store' } })
  }

  let body: Record<string, unknown>
  try { body = await req.json() } catch { return Response.json({ error: 'bad_json' }, { status: 400 }) }

  if (req.method === 'POST') {
    if (body.lead !== undefined) {
      if (!LEADS.includes(body.lead as (typeof LEADS)[number])) return Response.json({ error: 'bad_lead' }, { status: 400 })
      conf.lead = body.lead as number
    }
    let sub: PushSub | null = null
    if (body.subscription !== undefined) {
      sub = parseSub(body.subscription)
      if (!sub) return Response.json({ error: 'bad_subscription' }, { status: 400 })
      conf.subs = [...conf.subs.filter((x) => x.endpoint !== sub!.endpoint), sub].slice(-MAX_SUBS)
    }
    await writeJSON('push', conf)
    if (sub && body.test) {
      const r = await sendPush(sub, { title: 'Rappels activés', body: 'HEURE. te préviendra avant tes créneaux.', tag: 'heure-test' })
      if (r !== 'ok') return Response.json({ lead: conf.lead, test: r }, { status: 502 })
    }
    return Response.json({ lead: conf.lead, count: conf.subs.length })
  }

  if (req.method === 'DELETE') {
    if (typeof body.endpoint !== 'string') return Response.json({ error: 'bad_request' }, { status: 400 })
    conf.subs = conf.subs.filter((x) => x.endpoint !== body.endpoint)
    await writeJSON('push', conf)
    return Response.json({ count: conf.subs.length })
  }

  return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, POST, DELETE' } })
}

export const config: Config = { path: '/api/push', method: ['GET', 'POST', 'DELETE'] }
