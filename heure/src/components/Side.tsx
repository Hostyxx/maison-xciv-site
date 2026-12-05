import type { ReactNode } from 'react'
import { DAYS, SH, catTot, dayTot, du, ofDay, ofWeek, type State } from '../lib/model'
import { ACCENTS, type AccentId } from '../lib/theme'
import { cv } from '../lib/css'

type Props = {
  S: State
  wk: string
  sel: number
  onPick: (d: number) => void
  onAccent: (a: AccentId) => void
  onManageCats: () => void
  onCopy: () => void
  onBackup: () => void
  onSample: () => void
  onWipe: () => void
  reminders: ReactNode
}

/** Bento de la semaine : total, barres empilées par catégorie, détail, accent, actions. */
export function Side({ S, wk, sel, onPick, onAccent, onManageCats, onCopy, onBackup, onSample, onWipe, reminders }: Props) {
  const all = ofWeek(S, wk).reduce((a, b) => a + b.e - b.s, 0)
  const mx = Math.max(8 * 60, ...DAYS.map((_, i) => dayTot(S, wk, i)))
  const per = S.cats.map((c) => ({ ...c, m: catTot(S, wk, c.id) })).filter((c) => c.m).sort((a, b) => b.m - a.m)

  return (
    <aside className="side">
      <div className="bx">
        <h3>Ta semaine</h3>
        <div className="tot">{du(all)}<small>planifiées</small></div>
        <div className="ch">
          {DAYS.map((name, i) => {
            const t = dayTot(S, wk, i)
            const day = ofDay(S, wk, i)
            let k = 0
            return (
              <button key={i} className={`cl tap${i === sel ? ' on' : ''}`} aria-label={`${name} ${du(t)}`} onClick={() => onPick(i)}>
                <small>{t ? Math.round((t / 60) * 10) / 10 + 'h' : '·'}</small>
                <span className="st">
                  {S.cats.map((c) => {
                    const m = day.filter((b) => b.c === c.id).reduce((a, b) => a + b.e - b.s, 0)
                    return m ? <i key={c.id} style={{ height: `${(m / mx) * 100}%`, background: c.c, animationDelay: `${i * 50 + k++ * 40}ms` }} /> : null
                  })}
                </span>
                <b>{SH[i][0]}</b>
              </button>
            )
          })}
        </div>
      </div>

      <div className="bx">
        <div className="bh"><h3>Par catégorie</h3><button className="b sm tap" onClick={onManageCats}>Gérer</button></div>
        <div className="ct">
          {per.length ? per.map((c) => (
            <div key={c.id} className="cr" style={cv({ '--c': c.c })}>
              <i className="dot" /><span>{c.n}</span><b>{du(c.m)}</b>
              <em><i style={{ width: `${(c.m / all) * 100}%` }} /></em>
            </div>
          )) : <p className="note">Aucune heure planifiée.</p>}
        </div>
      </div>

      <div className="bx">
        <h3>Couleur de l'app</h3>
        <div className="sw">
          {ACCENTS.map((a) => (
            <button key={a.id} className="tap" style={cv({ '--s': a.c })} aria-label={a.n} aria-pressed={S.acc === a.id} onClick={() => onAccent(a.id)} />
          ))}
        </div>
      </div>

      {reminders}

      <div className="ac">
        <button className="b tap" onClick={onCopy}>Copier la semaine</button>
        <button className="b tap" onClick={onBackup}>Sauvegarde</button>
        <button className="b tap" onClick={onSample}>Recharger l'exemple</button>
        <button className="b tap" onClick={onWipe}>Tout effacer</button>
      </div>
    </aside>
  )
}
