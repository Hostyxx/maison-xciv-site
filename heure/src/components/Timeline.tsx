import { useRef, type ReactNode, type TouchEvent } from 'react'
import { DAYS, catOf, du, fm, nowMin, ofDay, type Block, type State } from '../lib/model'
import { cv } from '../lib/css'

type Props = {
  S: State
  wk: string
  sel: number
  today: number
  now: Date
  onEdit: (b: Block) => void
  onNew: () => void
  onSwipe: (dir: 1 | -1) => void
}

/** Timeline du jour : trous « Libre », ligne de l'heure, badges « En cours » / « Chevauche ». */
export function Timeline({ S, wk, sel, today, now, onEdit, onNew, onSwipe }: Props) {
  const tx = useRef<number | null>(null)
  const swipe = {
    onTouchStart: (e: TouchEvent) => { tx.current = e.touches[0].clientX },
    onTouchEnd: (e: TouchEvent) => {
      if (tx.current === null) return
      const dx = e.changedTouches[0].clientX - tx.current
      tx.current = null
      if (Math.abs(dx) > 70) onSwipe(dx < 0 ? 1 : -1)
    },
  }

  const l = ofDay(S, wk, sel)
  if (!l.length) {
    return (
      <ol className="tl" {...swipe}>
        <li className="em">
          <b>Rien de prévu</b>Ton {DAYS[sel].toLowerCase()} est vide.<br />
          <button className="b a tap" onClick={onNew}>Ajouter un créneau</button>
        </li>
      </ol>
    )
  }

  const td = sel === today, nm = nowMin(now)
  const items: ReactNode[] = []
  const nowRow = () => <li className="nw" key="now"><span>{fm(nm)}</span><i /></li>
  let end: number | null = null
  let nowDone = !td
  l.forEach((b, i) => {
    if (!nowDone && nm < b.s) { items.push(nowRow()); nowDone = true }
    if (end !== null && b.s - end >= 30) {
      items.push(<li className="it" key={`g${b.id}`} style={{ animationDelay: `${i * 40}ms` }}><span /><span className="gp">Libre · {du(b.s - end)}</span></li>)
    }
    const over = end !== null && b.s < end
    const live = td && nm >= b.s && nm < b.e
    const c = catOf(S, b.c)
    items.push(
      <li className="it" key={b.id} style={{ animationDelay: `${i * 40}ms` }}>
        <div className="tm"><b>{fm(b.s)}</b><small>{fm(b.e)}</small></div>
        <button className={`cd tap${live ? ' live' : ''}`} style={cv({ '--c': c.c })} onClick={() => onEdit(b)}>
          <span className="t">{b.t}</span>
          <span className="m">
            <span className="tag"><i />{c.n}</span>
            <span>{du(b.e - b.s)}</span>
            {live && <span className="fl l">En cours</span>}
            {over && <span className="fl w">Chevauche</span>}
          </span>
          {b.n && <span className="n">{b.n}</span>}
        </button>
      </li>,
    )
    end = end === null ? b.e : Math.max(end, b.e)
  })
  if (!nowDone && end !== null && nm >= end) items.push(nowRow())

  return <ol className="tl" {...swipe}>{items}</ol>
}
