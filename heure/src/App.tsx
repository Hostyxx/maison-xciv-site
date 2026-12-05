import { useEffect, useState } from 'react'
import { Loader } from './components/Loader'
import { Logo } from './components/Logo'
import { buzz } from './lib/haptics'
import { ACCENTS, applyAccent, isAccent, type AccentId } from './lib/theme'

const KEY = 'heure.v1'

function readAccent(): AccentId {
  try {
    const acc = JSON.parse(localStorage.getItem(KEY) || '{}')?.acc
    return isAccent(acc) ? acc : 'bleu'
  } catch {
    return 'bleu'
  }
}

/** Phase 1 : coquille de l'app (en-tête + couleur d'accent). Les écrans arrivent en phase 2. */
export function App() {
  const [acc, setAcc] = useState<AccentId>(readAccent)

  useEffect(() => {
    applyAccent(acc)
    try {
      const prev = JSON.parse(localStorage.getItem(KEY) || '{}') ?? {}
      localStorage.setItem(KEY, JSON.stringify({ ...prev, acc }))
    } catch {
      /* stockage indisponible (navigation privée) */
    }
  }, [acc])

  return (
    <>
      <Loader />
      <div className="mx-auto grid max-w-[1180px] items-start gap-x-8 gap-y-5 px-[max(4vw,16px)] pt-[max(18px,env(safe-area-inset-top))] pb-[120px] min-[861px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <header className="col-span-full flex items-center justify-between gap-3 pb-1.5">
          <Logo className="text-[30px]" />
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 whitespace-nowrap text-[13px] text-mut">
              <i className="size-[7px] rounded-full bg-[var(--ok)]" />
              <span className="max-[700px]:hidden">Sur cet appareil</span>
            </span>
            <button className="b a tap max-[700px]:hidden">Nouveau créneau</button>
          </div>
        </header>

        <section className="rounded-[28px] bg-soft p-5 min-[861px]:col-start-2">
          <h3 className="m-0 text-[15px] font-medium text-mut">Couleur de l'app</h3>
          <div className="mt-3 flex gap-2.5">
            {ACCENTS.map((a) => (
              <button
                key={a.id}
                className="tap size-11 rounded-full transition-[box-shadow,transform] duration-200"
                style={{
                  background: a.c,
                  boxShadow: `inset 0 0 0 3px var(--soft), 0 0 0 2px ${acc === a.id ? a.c : 'transparent'}`,
                }}
                aria-label={a.n}
                aria-pressed={acc === a.id}
                onClick={() => { setAcc(a.id); buzz() }}
              />
            ))}
          </div>
        </section>
      </div>
    </>
  )
}
