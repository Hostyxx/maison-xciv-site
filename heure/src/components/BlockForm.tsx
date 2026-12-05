import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { SH, catOf, du, fm, ofDay, tm, type Block, type State } from '../lib/model'
import { buzz } from '../lib/haptics'
import { cv } from '../lib/css'

export type BlockInput = { t: string; c: string; s: number; e: number; n: string; days: number[]; repeat: boolean }

type Props = {
  S: State
  edit: Block | null
  wk: string
  sel: number
  cat: string | null
  setCat: (id: string) => void
  focus: boolean
  onSubmit: (v: BlockInput) => void
  onDelete: () => void
  onCancel: () => void
  onNewCat: () => void
}

type Recent = { t: string; c: string; m: number }

/** Les 6 créneaux (titre + catégorie + durée) les plus fréquents. */
function recents(S: State): Recent[] {
  const seen = new Map<string, Recent & { k: number }>()
  for (const b of S.blocks) {
    const key = JSON.stringify([b.t, b.c, b.e - b.s])
    const r = seen.get(key)
    if (r) r.k++
    else seen.set(key, { t: b.t, c: b.c, m: b.e - b.s, k: 1 })
  }
  return [...seen.values()].sort((a, b) => b.k - a.k).slice(0, 6).filter((r) => S.cats.some((c) => c.id === r.c))
}

export function BlockForm({ S, wk, edit, sel, cat, setCat, focus, onSubmit, onDelete, onCancel, onNewCat }: Props) {
  const last = ofDay(S, wk, sel).at(-1)
  const [repeat, setRepeat] = useState(edit ? !edit.w : false)
  const [t, setT] = useState(edit?.t ?? '')
  const [n, setN] = useState(edit?.n ?? '')
  const [s, setS] = useState(fm(edit ? edit.s : last ? Math.min(last.e, 23 * 60) : 9 * 60))
  const [e, setE] = useState(fm(edit ? edit.e : last ? Math.min(last.e + 60, 23 * 60 + 55) : 10 * 60))
  const [days, setDays] = useState<Set<number>>(() => new Set([edit ? edit.d : sel]))
  const [err, setErr] = useState('')
  const titleRef = useRef<HTMLInputElement>(null)
  const rc = useMemo(() => recents(S), [S])
  const fc = cat && S.cats.some((c) => c.id === cat) ? cat : S.cats[0]?.id ?? null

  useEffect(() => {
    if (!focus) return
    const id = window.setTimeout(() => titleRef.current?.focus(), 280)
    return () => clearTimeout(id)
  }, [focus])

  const pickRecent = (r: Recent) => {
    setT(r.t)
    setCat(r.c)
    setE(fm(Math.min(tm(s || '09:00') + r.m, 23 * 60 + 59)))
    buzz()
  }

  const toggleDay = (i: number) => {
    setDays((prev) => {
      if (edit) return new Set([i])
      const nx = new Set(prev)
      if (nx.has(i)) nx.delete(i)
      else nx.add(i)
      if (!nx.size) nx.add(i)
      return nx
    })
    buzz()
  }

  const submit = (ev: FormEvent) => {
    ev.preventDefault()
    const title = t.trim()
    if (!title) return setErr('Donne un nom au créneau.')
    if (!fc) return setErr("Crée d'abord une catégorie avec « + Catégorie ».")
    if (!s || !e) return setErr('Indique le début et la fin.')
    const sm = tm(s), em = tm(e)
    if (em <= sm) return setErr('La fin doit être après le début.')
    onSubmit({ t: title, c: fc, s: sm, e: em, n: n.trim(), days: [...days], repeat })
  }

  return (
    <>
      <h3 id="shT">{edit ? 'Modifier le créneau' : 'Nouveau créneau'}</h3>
      <form onSubmit={submit} noValidate>
        {!edit && rc.length > 0 && (
          <div className="f">
            <span>Raccourcis</span>
            <div className="chips">
              {rc.map((r, i) => (
                <button key={i} type="button" className="chip" style={cv({ '--c': catOf(S, r.c).c })} onClick={() => pickRecent(r)}>
                  <i className="dot" />{r.t} · {du(r.m)}
                </button>
              ))}
            </div>
          </div>
        )}
        <input ref={titleRef} className="ti" maxLength={60} placeholder="Quoi ?" autoComplete="off" aria-label="Intitulé" value={t} onChange={(ev) => setT(ev.target.value)} />
        <div className="f">
          <span>Catégorie</span>
          <div className="chips">
            {S.cats.map((c) => (
              <button key={c.id} type="button" className="chip" style={cv({ '--c': c.c })} aria-pressed={c.id === fc} onClick={() => { setCat(c.id); buzz() }}>
                <i className="dot" />{c.n}
              </button>
            ))}
            <button type="button" className="chip add" onClick={onNewCat}>+ Catégorie</button>
          </div>
        </div>
        <div className="f">
          <span>{edit ? 'Jour' : 'Jours (plusieurs possibles)'}</span>
          <div className="chips">
            {SH.map((d, i) => (
              <button key={i} type="button" className="chip" aria-pressed={days.has(i)} onClick={() => toggleDay(i)}>{d}</button>
            ))}
          </div>
        </div>
        <div className="f">
          <span>Semaine</span>
          <div className="chips">
            <button type="button" className="chip" aria-pressed={!repeat} onClick={() => { setRepeat(false); buzz() }}>Cette semaine seulement</button>
            <button type="button" className="chip" aria-pressed={repeat} onClick={() => { setRepeat(true); buzz() }}>Toutes les semaines</button>
          </div>
        </div>
        <div className="two f">
          <div className="f" style={{ margin: 0 }}><label htmlFor="f-s">Début</label><input id="f-s" type="time" step={300} value={s} onChange={(ev) => setS(ev.target.value)} /></div>
          <div className="f" style={{ margin: 0 }}><label htmlFor="f-e">Fin</label><input id="f-e" type="time" step={300} value={e} onChange={(ev) => setE(ev.target.value)} /></div>
        </div>
        <div className="f">
          <label htmlFor="f-n">Note</label>
          <textarea id="f-n" maxLength={140} placeholder="Lieu, à préparer…" value={n} onChange={(ev) => setN(ev.target.value)} />
        </div>
        <p className="err" role="alert">{err}</p>
        <div className="row">
          {edit && <button type="button" className="b del tap" onClick={onDelete}>Supprimer</button>}
          <button type="button" className="b tap" onClick={onCancel}>Annuler</button>
          <button type="submit" className="b a tap">Enregistrer</button>
        </div>
      </form>
    </>
  )
}
