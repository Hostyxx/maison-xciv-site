import { useState } from 'react'
import { LEADS, type Lead, type usePush } from '../lib/push'
import { buzz } from '../lib/haptics'

const LABEL: Record<Lead, string> = { 0: 'Au début', 10: '10 min', 15: '15 min', 30: '30 min', 60: '1 h' }

type Props = {
  push: ReturnType<typeof usePush>
  onInstall: () => void
  onSync: () => void
  onEnabled: () => void
}

/** Bloc « Rappels » : délai « Me prévenir X min avant » + activation des notifications. */
export function Reminders({ push, onInstall, onSync, onEnabled }: Props) {
  const [err, setErr] = useState('')
  const run = async (p: Promise<string | null>, ok?: () => void) => { const e = await p; setErr(e ?? ''); if (!e) ok?.() }

  const { status } = push
  let content
  if (status === 'needs-install') {
    content = (<>
      <p className="cinfo">Sur iPhone, les rappels arrivent seulement si HEURE. est installée sur ton écran d'accueil.</p>
      <button className="b sm tap" onClick={onInstall}>Comment faire</button>
    </>)
  } else if (status === 'unsupported') {
    content = <p className="cinfo">Ce navigateur ne gère pas les notifications.</p>
  } else if (status === 'denied') {
    content = <p className="cinfo">Notifications bloquées. Autorise-les dans Réglages › Notifications › HEURE.</p>
  } else if (status === 'needs-sync') {
    content = (<>
      <p className="cinfo">Connecte d'abord la synchro avec ta clé : c'est le serveur qui t'envoie les rappels.</p>
      <button className="b sm tap" onClick={onSync}>Synchronisation</button>
    </>)
  } else {
    content = (<>
      <div className="f rmf">
        <span>Me prévenir</span>
        <div className="chips">
          {LEADS.map((l) => (
            <button key={l} type="button" className="chip" aria-pressed={push.lead === l} onClick={() => { buzz(); void run(push.setLead(l)) }}>{LABEL[l]}</button>
          ))}
        </div>
      </div>
      {status === 'on' ? (
        <div className="rmr">
          <span className="note">{push.lead ? `${LABEL[push.lead]} avant chaque créneau.` : 'Au début de chaque créneau.'}</span>
          <button className="b sm tap" disabled={push.busy} onClick={() => void run(push.disable())}>Désactiver</button>
        </div>
      ) : (
        <button className="b a tap rmb" disabled={push.busy} onClick={() => { buzz(); void run(push.enable(), onEnabled) }}>
          {push.busy ? 'Activation…' : 'Activer les rappels'}
        </button>
      )}
    </>)
  }

  return (
    <div className="bx rm">
      <h3>Rappels</h3>
      {content}
      {err && <p className="err" role="alert">{err}</p>}
    </div>
  )
}
