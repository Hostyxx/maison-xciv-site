import { sendNotification, setVapidDetails } from 'web-push'
import type { PushSub } from './store'

export type SendResult = 'ok' | 'gone' | 'error'

let configured = false
function setup(): boolean {
  if (configured) return true
  const pub = Netlify.env.get('VAPID_PUBLIC_KEY'), priv = Netlify.env.get('VAPID_PRIVATE_KEY')
  if (!pub || !priv) return false
  // Apple exige un « subject » mailto: ou https: ; on met l'adresse du site.
  setVapidDetails(Netlify.env.get('VAPID_SUBJECT') || 'https://heure-app.netlify.app', pub, priv)
  return (configured = true)
}

export async function sendPush(sub: PushSub, payload: object): Promise<SendResult> {
  if (!setup()) return 'error'
  try {
    await sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify(payload), { TTL: 600, urgency: 'high' })
    return 'ok'
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode
    return code === 404 || code === 410 ? 'gone' : 'error'
  }
}
