import { catOf, du, fm, type State } from '../../src/lib/model'

const WEEK = 7 * 1440

/** Jour (0 = lundi), minute du jour et date AAAA-MM-JJ à Paris pour un instant donné. */
export function paris(t: number) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Paris', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date(t)).map((p) => [p.type, p.value]),
  )
  const dow = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday)
  return { dow, min: Number(parts.hour) * 60 + Number(parts.minute), date: `${parts.year}-${parts.month}-${parts.day}` }
}

export type Reminder = { key: string; title: string; body: string; tag: string }

/**
 * Rappels dus entre la dernière exécution (exclue) et maintenant (inclus), heure de Paris.
 * On regarde au plus 10 minutes en arrière pour rattraper une exécution manquée.
 * La clé (date du rappel + créneau + horaire + délai) sert à ne jamais envoyer deux fois.
 */
export function dueReminders(S: State, lead: number, now: number, lastRun: number | null): Reminder[] {
  const span = lastRun ? Math.min(10, Math.max(1, Math.round((now - lastRun) / 60_000))) : 1
  const out: Reminder[] = []
  for (let j = 0; j < span; j++) {
    const t = now - j * 60_000
    const p = paris(t)
    const w = p.dow * 1440 + p.min
    for (const b of S.blocks) {
      const r = (((b.d * 1440 + b.s - lead) % WEEK) + WEEK) % WEEK
      if (r !== w) continue
      const cat = catOf(S, b.c).n
      out.push({
        key: `${p.date}|${b.id}|${b.s}|${lead}`,
        title: lead ? `${b.t} dans ${du(lead)}` : `${b.t} commence`,
        body: `${fm(b.s)} → ${fm(b.e)} · ${cat}${b.n ? ' — ' + b.n : ''}`,
        tag: `heure-${b.id}`,
      })
    }
  }
  return out
}
