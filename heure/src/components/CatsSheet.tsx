import { useEffect, useRef, useState } from 'react'
import { PAL, catTot, du, plural, type Category, type State } from '../lib/model'
import { buzz } from '../lib/haptics'
import { cv } from '../lib/css'

type Props = {
  S: State
  wk: string
  /** Ouverte depuis « + Catégorie » du formulaire : directement en création, se ferme après. */
  fromForm: boolean
  onSave: (ce: Category | null, name: string, color: string) => void
  onDelete: (ce: Category) => void
  onClose: () => void
}

/** Première couleur de la palette pas encore utilisée. */
function defaultColor(S: State) {
  const used = new Set(S.cats.map((x) => x.c))
  return PAL.find((p) => !used.has(p)) || PAL[S.cats.length % PAL.length]
}

export function CatsSheet({ S, wk, fromForm, onSave, onDelete, onClose }: Props) {
  const [pane, setPane] = useState<'list' | 'edit'>(fromForm ? 'edit' : 'list')
  const [ce, setCe] = useState<Category | null>(null)
  const [name, setName] = useState('')
  const [cc, setCc] = useState(() => defaultColor(S))
  const [err, setErr] = useState('')
  const nameRef = useRef<HTMLInputElement>(null)

  const paneEdit = (c?: Category) => {
    setCe(c ?? null)
    setErr('')
    setName(c ? c.n : '')
    setCc(c ? c.c : defaultColor(S))
    setPane('edit')
  }

  useEffect(() => {
    if (pane !== 'edit') return
    const id = window.setTimeout(() => nameRef.current?.focus(), 200)
    return () => clearTimeout(id)
  }, [pane, ce])

  const save = () => {
    const n = name.trim()
    if (!n) return setErr('Donne un nom à la catégorie.')
    if (S.cats.some((c) => c.n.toLowerCase() === n.toLowerCase() && c.id !== ce?.id)) return setErr('Cette catégorie existe déjà.')
    onSave(ce, n, cc)
    buzz()
    if (!fromForm) setPane('list')
  }

  if (pane === 'list') {
    return (
      <div>
        <h3 id="cT">Tes catégories</h3>
        <ul className="cl3">
          {S.cats.length ? S.cats.map((c) => {
            const m = catTot(S, wk, c.id)
            return (
              <li key={c.id}>
                <button type="button" className="tap" style={cv({ '--c': c.c })} onClick={() => paneEdit(c)}>
                  <i className="dot" /><span>{c.n}</span><small>{m ? du(m) + ' / sem.' : '—'}</small>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="m9 6 6 6-6 6" /></svg>
                </button>
              </li>
            )
          }) : <li className="cinfo">Aucune catégorie pour l'instant.</li>}
        </ul>
        <div className="row">
          <button type="button" className="b tap" onClick={onClose}>Fermer</button>
          <button type="button" className="b a tap" onClick={() => paneEdit()}>Nouvelle catégorie</button>
        </div>
      </div>
    )
  }

  const count = ce ? S.blocks.filter((b) => b.c === ce.id).length : 0
  return (
    <div>
      <h3 id="cT">{ce ? 'Modifier la catégorie' : 'Nouvelle catégorie'}</h3>
      <input ref={nameRef} className="ti" maxLength={28} placeholder="Ex. VTC" autoComplete="off" aria-label="Nom de la catégorie" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="f">
        <span>Couleur</span>
        <div className="pal">
          {PAL.map((p) => (
            <button key={p} type="button" className="tap" style={cv({ '--s': p })} aria-label={`Couleur ${p}`} aria-pressed={p === cc} onClick={() => { setCc(p); buzz() }} />
          ))}
        </div>
      </div>
      <p className="cinfo">
        {ce
          ? count
            ? `${plural(count, 'créneau')} dans cette catégorie. Les supprimer en même temps que la catégorie se fait d'un geste, et tu peux annuler.`
            : 'Aucun créneau dans cette catégorie.'
          : 'Exemples : VTC, Cours, Rendez-vous, Famille…'}
      </p>
      <p className="err" role="alert">{err}</p>
      <div className="row">
        {ce && <button type="button" className="b del tap" onClick={() => { onDelete(ce); setPane('list') }}>Supprimer</button>}
        <button type="button" className="b tap" onClick={() => (fromForm ? onClose() : setPane('list'))}>Retour</button>
        <button type="button" className="b a tap" onClick={save}>Enregistrer</button>
      </div>
    </div>
  )
}
