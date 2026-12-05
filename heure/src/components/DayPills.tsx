import { DAYS, SH, catOf, dayDate, ofDay, type State } from '../lib/model'

type Props = { S: State; wk: string; sel: number; today: number; onPick: (d: number) => void }

export function DayPills({ S, wk, sel, today, onPick }: Props) {
  return (
    <div className="days" role="tablist" aria-label="Jours">
      {DAYS.map((name, i) => {
        const cs = [...new Set(ofDay(S, wk, i).map((b) => b.c))].slice(0, 3)
        return (
          <button
            key={i}
            className={`dy tap${i === sel ? ' on' : ''}${i === today ? ' t' : ''}`}
            role="tab"
            aria-selected={i === sel}
            aria-label={name}
            onClick={() => onPick(i)}
          >
            <small>{SH[i]}</small>
            <b>{dayDate(wk, i).getDate()}</b>
            <span className="ds">
              {cs.map((c) => <i key={c} style={{ background: catOf(S, c).c }} />)}
            </span>
          </button>
        )
      })}
    </div>
  )
}
