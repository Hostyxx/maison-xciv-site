import { useEffect, useRef, useState, type FormEvent } from 'react'
import { fm } from '../lib/model'

type Props = {
  connected: boolean
  lastSync: number
  focus: boolean
  onConnect: (key: string) => Promise<string | null>
  onDisconnect: () => void
  onClose: () => void
}

export function SyncSheet({ connected, lastSync, focus, onConnect, onDisconnect, onClose }: Props) {
  const [key, setKey] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!focus || connected) return
    const id = window.setTimeout(() => ref.current?.focus(), 280)
    return () => clearTimeout(id)
  }, [focus, connected])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const m = await onConnect(key)
    setBusy(false)
    if (m) setErr(m)
    else onClose()
  }

  if (connected) {
    const d = lastSync ? new Date(lastSync) : null
    return (
      <>
        <h3 id="yT">Synchronisation</h3>
        <p className="cinfo">
          Cet appareil est synchronisé. Tes créneaux se retrouvent sur tous les appareils où tu as entré ta clé.
          {d ? ` Dernière synchro à ${fm(d.getHours() * 60 + d.getMinutes())}.` : ''}
        </p>
        <div className="row">
          <button type="button" className="b del tap" onClick={() => { onDisconnect(); onClose() }}>Déconnecter</button>
          <button type="button" className="b a tap" onClick={onClose}>Fermer</button>
        </div>
      </>
    )
  }

  return (
    <>
      <h3 id="yT">Synchronisation</h3>
      <p className="cinfo">Entre ta clé personnelle pour retrouver ton emploi du temps sur tous tes appareils. Sans clé, tout reste sur cet appareil.</p>
      <form onSubmit={submit} noValidate>
        <input type="text" name="username" value="HEURE." autoComplete="username" readOnly hidden />
        <input
          ref={ref} className="ti" type="password" placeholder="Ta clé" autoComplete="current-password"
          aria-label="Clé personnelle" value={key} onChange={(e) => { setKey(e.target.value); setErr('') }}
        />
        <p className="err" role="alert">{err}</p>
        <div className="row">
          <button type="button" className="b tap" onClick={onClose}>Fermer</button>
          <button type="submit" className="b a tap" disabled={busy}>{busy ? 'Connexion…' : 'Connecter'}</button>
        </div>
      </form>
    </>
  )
}
