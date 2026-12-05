import { useState } from 'react'
import type { State } from '../lib/model'

type Props = {
  S: State
  onClose: () => void
  onCopied: (ok: boolean) => void
  /** Retourne un message d'erreur, ou null si l'import a réussi. */
  onImport: (raw: string) => string | null
}

export function BackupSheet({ S, onClose, onCopied, onImport }: Props) {
  const [txt, setTxt] = useState(() => JSON.stringify({ app: 'HEURE.', v: 1, cats: S.cats, blocks: S.blocks }, null, 1))
  const [err, setErr] = useState('')
  const copy = async (el: HTMLTextAreaElement | null) => {
    try { await navigator.clipboard.writeText(txt); onCopied(true) } catch { el?.select(); onCopied(false) }
  }
  return (
    <>
      <h3 id="kT">Sauvegarde</h3>
      <p className="cinfo">Copie ce texte pour garder ton emploi du temps, ou colles-en un et importe-le pour le récupérer sur un autre appareil.</p>
      <textarea id="bk" className="bk" aria-label="Données de sauvegarde" spellCheck={false} value={txt} onChange={(e) => setTxt(e.target.value)} />
      <p className="err" role="alert">{err}</p>
      <div className="row">
        <button type="button" className="b tap" onClick={onClose}>Fermer</button>
        <button type="button" className="b tap" onClick={() => copy(document.getElementById('bk') as HTMLTextAreaElement | null)}>Copier</button>
        <button type="button" className="b a tap" onClick={() => setErr(onImport(txt) ?? '')}>Importer</button>
      </div>
    </>
  )
}
