import { isAccent, type AccentId } from './theme'

/* ---------- Types ---------- */
export type Category = { id: string; n: string; c: string }
/**
 * d : jour 0 (lundi) → 6 (dimanche) · s/e : minutes depuis minuit
 * w : lundi de la semaine (AAAA-MM-JJ) ; absent = répété toutes les semaines
 */
export type Block = { id: string; d: number; s: number; e: number; t: string; c: string; n: string; w?: string }
export type State = { blocks: Block[]; cats: Category[]; isSample: boolean; acc: AccentId }

/* ---------- Constantes (identiques à la référence) ---------- */
export const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']
export const SH = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
export const MO = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
export const PAL = ['#2B59FF', '#FF4F12', '#8A5CF6', '#22C55E', '#FFB020', '#00B8D9', '#EE2F8A', '#0F9F8F', '#64748B', '#B45309']
export const DEF = (): Category[] => [
  { id: 'vtc', n: 'VTC', c: '#2B59FF' },
  { id: 'fl', n: 'Foot Locker', c: '#FF4F12' },
  { id: 'xciv', n: 'MAISON XCIV', c: '#8A5CF6' },
  { id: 'sport', n: 'Sport', c: '#22C55E' },
  { id: 'perso', n: 'Perso', c: '#FFB020' },
]
const LEGACY: Record<string, { n: string; c: string }> = {
  elk: { n: 'Alternance Elkix', c: '#64748B' },
  cours: { n: 'Cours', c: '#00B8D9' },
}
export const KEY = 'heure.v1'

/* ---------- Helpers ---------- */
export const tm = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m }
export const fm = (m: number) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
export const du = (m: number) => {
  const h = Math.floor(m / 60), r = m % 60
  return h ? (r ? h + ' h ' + String(r).padStart(2, '0') : h + ' h') : r + ' min'
}
const okC = (c: unknown) => (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c) ? c : '#888888')
export const uid = () => Math.random().toString(36).slice(2, 9)
export const plural = (n: number, w: string, p = 'x') => `${n} ${w}${n > 1 ? p : ''}`

const B = (d: number, s: string, e: string, t: string, c: string, n = ''): Block => ({ id: uid(), d, s: tm(s), e: tm(e), t, c, n })
export const sample = (): Block[] => [
  B(0, '07:00', '12:00', 'Shift VTC', 'vtc', 'Matin, courses aéroports'),
  B(0, '18:30', '20:00', 'Séance jambes', 'sport', 'Fitness Park'),
  B(1, '10:00', '13:00', 'Projets clients', 'xciv', 'Relances + devis'),
  B(1, '16:00', '22:00', 'Shift VTC', 'vtc', 'Soirée Paris centre'),
  B(2, '07:00', '12:00', 'Shift VTC', 'vtc'),
  B(2, '18:30', '20:00', 'Haut du corps', 'sport'),
  B(3, '14:00', '18:00', 'Dev produit', 'xciv', 'Sprint en cours'),
  B(3, '19:00', '23:30', 'Shift VTC', 'vtc', 'Sorties de soirée'),
  B(4, '07:00', '12:00', 'Shift VTC', 'vtc'),
  B(4, '18:30', '20:00', 'Séance athlétique', 'sport'),
  B(5, '10:00', '19:00', 'Vente', 'fl', "Val d'Europe"),
  B(6, '10:00', '18:00', 'Vente', 'fl', "Val d'Europe"),
  B(6, '19:00', '21:00', 'Préparer la semaine', 'perso'),
]
export const fresh = (acc?: AccentId): State => ({ blocks: sample(), cats: DEF(), isSample: true, acc: acc || 'bleu' })

/** Valide et nettoie des données venant du stockage ou d'un import (jamais de confiance). */
export function norm(p: any, acc?: AccentId): State {
  const a: AccentId | undefined = isAccent(p?.acc) ? p.acc : acc
  if (!p || !Array.isArray(p.blocks)) return fresh(a)
  if (p.isSample && !Array.isArray(p.cats)) return fresh(a)
  const cats: Category[] = Array.isArray(p.cats)
    ? p.cats.filter((c: any) => c && c.id && c.n).map((c: any) => ({ id: String(c.id), n: String(c.n).slice(0, 28), c: okC(c.c) }))
    : DEF()
  const blocks: Block[] = p.blocks
    .filter((b: any) => b && Number.isInteger(b.d) && b.d >= 0 && b.d < 7 && Number.isFinite(b.s) && Number.isFinite(b.e) && b.e > b.s && b.s >= 0 && b.e <= 24 * 60)
    .map((b: any) => ({ id: String(b.id || uid()), d: b.d, s: Math.round(b.s), e: Math.round(b.e), t: String(b.t || 'Sans titre').slice(0, 60), c: String(b.c), n: String(b.n || '').slice(0, 140), ...(typeof b.w === 'string' && WK_RE.test(b.w) ? { w: b.w } : {}) }))
  for (const b of blocks) {
    if (!cats.some((c) => c.id === b.c)) cats.push({ id: b.c, n: LEGACY[b.c]?.n || 'Autre', c: LEGACY[b.c]?.c || '#64748B' })
  }
  return { blocks, cats, isSample: !!p.isSample, acc: a || 'bleu' }
}

export function load(): State {
  try {
    const r = localStorage.getItem(KEY)
    if (r) return norm(JSON.parse(r))
  } catch { /* stockage illisible */ }
  return fresh()
}

export function persist(S: State): void {
  try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* plein / privé */ }
}

/* ---------- Sélecteurs (pour une semaine donnée : wk = lundi AAAA-MM-JJ) ---------- */
export const inWeek = (b: Block, wk: string) => !b.w || b.w === wk
export const ofWeek = (S: State, wk: string) => S.blocks.filter((b) => inWeek(b, wk))
export const ofDay = (S: State, wk: string, d: number) => S.blocks.filter((b) => b.d === d && inWeek(b, wk)).sort((a, b) => a.s - b.s || a.e - b.e)
export const dayTot = (S: State, wk: string, d: number) => ofDay(S, wk, d).reduce((a, b) => a + b.e - b.s, 0)
export const catTot = (S: State, wk: string, id: string) => ofWeek(S, wk).filter((b) => b.c === id).reduce((a, b) => a + b.e - b.s, 0)
export const catOf = (S: State, id: string): Category => S.cats.find((c) => c.id === id) || { id, n: 'Autre', c: '#888888' }

/* ---------- Dates ---------- */
const WK_RE = /^\d{4}-\d{2}-\d{2}$/
const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
/** Lundi (AAAA-MM-JJ) de la semaine contenant `now`, décalée de `off` semaines. */
export function weekKey(now = new Date(), off = 0) {
  const d = new Date(now)
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - todayIdx(now) + off * 7)
  return ymd(d)
}
/** Date du jour i (0 = lundi) de la semaine wk. */
export function dayDate(wk: string, i: number) {
  const [y, m, dd] = wk.split('-').map(Number)
  return new Date(y, m - 1, dd + i, 12)
}
export const todayIdx = (now = new Date()) => (now.getDay() + 6) % 7
export const nowMin = (now = new Date()) => now.getHours() * 60 + now.getMinutes()
export const dateOf = (i: number, now = new Date()) => {
  const d = new Date(now)
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - todayIdx(now) + i)
  return d
}
