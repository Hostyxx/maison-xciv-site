import { catOf, du, fm, type State } from '../../src/lib/model'

const WEEK = 7 * 1440

/**
 * Semaine (lundi) du créneau dont le rappel tombe dans la semaine `mon`.
 * Un rappel d'un créneau du lundi 00:10 avec 30 min d'avance tombe le dimanche précédent :
 * le créneau appartient alors à la semaine suivante.
 */
function weekOfBlock(mon: string, reminderMin: number): string {
  if (reminderMin >= 0 && reminderMin < WEEK) return mon
  const [y, m, d] = mon.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + (reminderMin < 0 ? 7 : -7))).toISOString().slice(0, 10)
}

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
    // Lundi de la semaine (heure de Paris) de ce rappel
    const [y, m, dd] = p.date.split('-').map(Number)
    const mon = new Date(Date.UTC(y, m - 1, dd - p.dow)).toISOString().slice(0, 10)
    for (const b of S.blocks) {
      // Créneau rattaché à une autre semaine : pas de rappel
      if (b.w && b.w !== weekOfBlock(mon, b.d * 1440 + b.s - lead)) continue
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
