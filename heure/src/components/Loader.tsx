import { useEffect, useState } from 'react'

const LETTERS = ['H', 'E', 'U', 'R', 'E']

/**
 * Écran de chargement : les lettres montent une à une, puis le point tombe et rebondit.
 * Se retire 1,4 s après le chargement de la page (2,6 s au maximum), comme la référence.
 */
export function Loader() {
  const [out, setOut] = useState(false)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    const hide = () => setOut(true)
    let t1 = 0
    const onLoad = () => { t1 = window.setTimeout(hide, 1400) }
    if (document.readyState === 'complete') onLoad()
    else window.addEventListener('load', onLoad, { once: true })
    const t2 = window.setTimeout(hide, 2600)
    return () => {
      window.removeEventListener('load', onLoad)
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [])

  useEffect(() => {
    if (!out) return
    // Retire le nœud après le volet (0,7 s) pour ne plus bloquer les taps.
    const t = window.setTimeout(() => setGone(true), 750)
    return () => clearTimeout(t)
  }, [out])

  if (gone) return null
  return (
    <div className={`loader${out ? ' out' : ''}`} aria-hidden="true">
      <div className="lg">
        {LETTERS.map((l, i) => (
          <span key={i} style={{ animationDelay: `${i * 0.05}s` }}>{l}</span>
        ))}
        <span className="p">.</span>
      </div>
    </div>
  )
}
