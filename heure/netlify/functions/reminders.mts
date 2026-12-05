import type { Config } from '@netlify/functions'
import { dueReminders } from '../lib/reminders'
import { readJSON, writeJSON, type PushConf, type SentLog, type Stored } from '../lib/store'
import { sendPush } from '../lib/webpush'

/**
 * Lancée chaque minute par Netlify : envoie les rappels des créneaux qui commencent bientôt
 * (heure de Paris). Chaque rappel est inscrit dans « sent » AVANT l'envoi : jamais deux fois.
 */
export default async () => {
  const now = Date.now()
  const cron = await readJSON<{ last: number | null }>('cron', { last: null })
  await writeJSON('cron', { last: now })

  const conf = await readJSON<PushConf>('push', { lead: 15, subs: [] })
  if (!conf.subs.length) return
  const data = await readJSON<Stored | null>('state', null)
  if (!data?.state) return

  const sent = await readJSON<SentLog>('sent', {})
  const due = dueReminders(data.state, conf.lead, now, cron.last).filter((r) => !sent[r.key])
  if (!due.length) return

  // On garde 3 jours d'historique, puis on enregistre avant d'envoyer.
  for (const k of Object.keys(sent)) if (now - sent[k] > 3 * 86_400_000) delete sent[k]
  for (const r of due) sent[r.key] = now
  await writeJSON('sent', sent)

  const gone = new Set<string>()
  for (const r of due) {
    const results = await Promise.all(conf.subs.map((s) => sendPush(s, { title: r.title, body: r.body, tag: r.tag })))
    results.forEach((res, i) => { if (res === 'gone') gone.add(conf.subs[i].endpoint) })
  }
  if (gone.size) {
    const fresh = await readJSON<PushConf>('push', { lead: conf.lead, subs: [] })
    await writeJSON('push', { ...fresh, subs: fresh.subs.filter((s) => !gone.has(s.endpoint)) })
  }
  console.log(`rappels envoyés : ${due.length}, abonnements expirés : ${gone.size}`)
}

// Toutes les minutes (le calcul de l'heure de Paris se fait dans le code, l'horaire cron est en UTC).
export const config: Config = { schedule: '* * * * *' }
