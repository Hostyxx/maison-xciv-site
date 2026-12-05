type Props = { onClose: () => void }

const Share = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ verticalAlign: '-3px' }}>
    <path d="M12 3v12M8 7l4-4 4 4" /><path d="M6 11v8a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-8" />
  </svg>
)

/** Écran affiché sur iPhone quand HEURE. n'est pas installée (requis pour les notifications). */
export function InstallSheet({ onClose }: Props) {
  return (
    <>
      <h3 id="iT">Installer HEURE.</h3>
      <p className="cinfo">Sur iPhone, les notifications ne marchent que si l'app est sur ton écran d'accueil (iOS 16.4 ou plus récent).</p>
      <ol className="steps">
        <li><b>1</b><span>Dans Safari, touche le bouton Partager <Share /> en bas de l'écran.</span></li>
        <li><b>2</b><span>Choisis « Sur l'écran d'accueil », puis « Ajouter ».</span></li>
        <li><b>3</b><span>Ouvre HEURE. depuis ton écran d'accueil, puis active les rappels.</span></li>
      </ol>
      <div className="row">
        <button type="button" className="b a tap" onClick={onClose}>J'ai compris</button>
      </div>
    </>
  )
}
