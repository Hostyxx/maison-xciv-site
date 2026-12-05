type Props = { className?: string }

/** « HEURE. » — Geist 900, point dans la couleur d'accent. */
export function Logo({ className = '' }: Props) {
  return (
    <div className={`lg ${className}`} aria-label="HEURE.">
      HEURE<span className="p">.</span>
    </div>
  )
}
