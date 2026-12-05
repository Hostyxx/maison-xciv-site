import { DAYS, catOf, dayTot, du, fm, nowMin, ofDay, plural, type State } from '../lib/model'

type Props = { S: State; wk: string; sel: number; today: number; now: Date }

/** Carte accent : « En ce moment » (avec progression) / « Prochain » / bilan du jour. */
export function Hero({ S, wk, sel, today, now }: Props) {
  const l = ofDay(S, wk, sel)
  let body
  if (sel !== today) {
    body = l.length ? (
      <>
        <div className="k">{DAYS[sel]}</div>
        <div><h2>{plural(l.length, 'créneau')}</h2><div className="sm">De {fm(l[0].s)} à {fm(Math.max(...l.map((b) => b.e)))}</div></div>
        <div className="big">{du(dayTot(S, wk, sel))}<small>planifiées</small></div>
      </>
    ) : (
      <>
        <div className="k">{DAYS[sel]}</div>
        <div><h2>Journée libre</h2><div className="sm">Rien de prévu pour l'instant.</div></div>
        <div className="big">0 h</div>
      </>
    )
  } else {
    const nm = nowMin(now)
    const cur = l.find((b) => nm >= b.s && nm < b.e)
    const nx = l.find((b) => b.s > nm)
    if (cur) {
      const p = ((nm - cur.s) / (cur.e - cur.s)) * 100
      body = (
        <>
          <div className="k"><i />En ce moment · {catOf(S, cur.c).n}</div>
          <div><h2>{cur.t}</h2><div className="sm">{fm(cur.s)} → {fm(cur.e)}{nx ? ` · ensuite ${nx.t}` : ''}</div></div>
          <div className="big">{du(cur.e - nm)}<small>restantes</small></div>
          <div className="pg"><i style={{ width: `${p}%` }} /></div>
        </>
      )
    } else if (nx) {
      body = (
        <>
          <div className="k">Prochain · {catOf(S, nx.c).n}</div>
          <div><h2>{nx.t}</h2><div className="sm">{fm(nx.s)} → {fm(nx.e)}</div></div>
          <div className="big">{du(nx.s - nm)}<small>avant le début</small></div>
        </>
      )
    } else {
      body = (
        <>
          <div className="k">Aujourd'hui</div>
          <div>
            <h2>{l.length ? 'Journée terminée' : 'Journée libre'}</h2>
            <div className="sm">{l.length ? `${du(dayTot(S, wk, sel))} faites aujourd'hui.` : 'Ajoute un créneau avec le bouton +.'}</div>
          </div>
          <div className="big">{du(dayTot(S, wk, sel))}</div>
        </>
      )
    }
  }
  return <div className="hero">{body}</div>
}
