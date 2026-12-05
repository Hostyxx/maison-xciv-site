import { useState } from 'react'
import { DAYS, SH } from '../lib/model'
import { buzz } from '../lib/haptics'

type Props = { sel: number; onCancel: () => void; onConfirm: (days: number[]) => void }

export function DupSheet({ sel, onCancel, onConfirm }: Props) {
  const [dd, setDd] = useState<Set<number>>(() => new Set())
  const toggle = (i: number) => {
    setDd((p) => { const n = new Set(p); if (n.has(i)) n.delete(i); else n.add(i); return n })
    buzz()
  }
  return (
    <>
      <h3 id="dT">Dupliquer la journée</h3>
      <div className="f">
        <span>Copier les créneaux du {DAYS[sel].toLowerCase()} vers :</span>
        <div className="chips">
          {SH.map((d, i) => i === sel ? null : (
            <button key={i} type="button" className="chip" aria-pressed={dd.has(i)} onClick={() => toggle(i)}>{d}</button>
          ))}
        </div>
      </div>
      <div className="row">
        <button type="button" className="b tap" onClick={onCancel}>Annuler</button>
        <button type="button" className="b a tap" onClick={() => onConfirm([...dd])}>Dupliquer</button>
      </div>
    </>
  )
}
