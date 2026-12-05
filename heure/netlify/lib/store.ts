import { getStore } from '@netlify/blobs'
import type { State } from '../../src/lib/model'

/** Contenu du store Blobs « heure » (une seule utilisatrice / un seul utilisateur). */
export type Stored = { state: State; at: number }
export type PushSub = { endpoint: string; keys: { p256dh: string; auth: string }; at: number }
export type PushConf = { lead: number; subs: PushSub[] }
export type SentLog = Record<string, number>

export const LEADS = [0, 10, 15, 30, 60] as const
export const store = () => getStore({ name: 'heure', consistency: 'strong' })

export async function readJSON<T>(key: string, fallback: T): Promise<T> {
  const v = (await store().get(key, { type: 'json' })) as T | null
  return v ?? fallback
}
export const writeJSON = (key: string, v: unknown) => store().setJSON(key, v)
