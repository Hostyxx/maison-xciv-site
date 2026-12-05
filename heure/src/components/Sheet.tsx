import type { ReactNode } from 'react'

type Props = {
  open: boolean
  onClose: () => void
  labelledBy: string
  /** Au-dessus des autres feuilles (catégories, sauvegarde) */
  top?: boolean
  children: ReactNode
}

/** Feuille : modale centrée sur grand écran, bottom sheet sous 600 px. Toujours montée pour l'animation. */
export function Sheet({ open, onClose, labelledBy, top, children }: Props) {
  return (
    <div
      className={`ov${open ? ' on' : ''}${top ? ' z2' : ''}`}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      aria-hidden={!open}
      inert={!open}
    >
      <div className="sh" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        <div className="gr" />
        {children}
      </div>
    </div>
  )
}
