import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader } from './components/Loader'
import { Logo } from './components/Logo'
import { DayPills } from './components/DayPills'
import { Hero } from './components/Hero'
import { Timeline } from './components/Timeline'
import { Side } from './components/Side'
import { Sheet } from './components/Sheet'
import { BlockForm, type BlockInput } from './components/BlockForm'
import { CatsSheet } from './components/CatsSheet'
import { DupSheet } from './components/DupSheet'
import { BackupSheet } from './components/BackupSheet'
import { Toast, type ToastState } from './components/Toast'
import { SyncSheet } from './components/SyncSheet'
import { useSync, type SyncStatus } from './lib/sync'
import { usePush, isIOS, isStandalone } from './lib/push'
import { Reminders } from './components/Reminders'
import { InstallSheet } from './components/InstallSheet'
import {
  DAYS, MO, catOf, dayDate, dayTot, du, fm, fresh, inWeek, load, norm, ofDay, persist, plural, todayIdx, uid, weekKey,
  type Block, type Category, type State,
} from './lib/model'
import { applyAccent, type AccentId } from './lib/theme'
import { buzz } from './lib/haptics'

type SheetId = 'form' | 'dup' | 'cats' | 'bak' | 'sync' | 'install'
/** Ordre de fermeture avec Échap : la feuille du dessus d'abord. */
const STACK: SheetId[] = ['install', 'sync', 'bak', 'cats', 'dup', 'form']

const SYNC_LABEL: Record<SyncStatus, [string, string]> = {
  local: ['Sur cet appareil', 'var(--ok)'],
  syncing: ['Synchronisation…', 'var(--mut)'],
  synced: ['Synchronisé', 'var(--ok)'],
  offline: ['Hors ligne', 'var(--mut)'],
  badkey: ['Clé refusée', 'var(--danger)'],
  unconfigured: ['Sur cet appareil', 'var(--mut)'],
}

/** Horloge : se met à jour à chaque changement de minute et au retour sur l'app. */
function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let t = 0
    const tick = () => {
      setNow(new Date())
      t = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50)
    }
    t = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50)
    const vis = () => { if (!document.hidden) setNow(new Date()) }
    document.addEventListener('visibilitychange', vis)
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', vis) }
  }, [])
  return now
}

export function App() {
  const [S, setState] = useState<State>(load)
  const now = useNow()
  const today = todayIdx(now)
  const [sel, setSel] = useState(today)
  // Semaine affichée : décalage en semaines par rapport à la semaine en cours
  const [off, setOff] = useState(0)
  const wk = weekKey(now, off)
  const curDay = off === 0 ? today : -1

  // Feuilles : ouvertes + « seed » pour réinitialiser leur contenu à chaque ouverture
  const [open, setOpen] = useState<Record<SheetId, boolean>>({ form: false, dup: false, cats: false, bak: false, sync: false, install: false })
  const [seed, setSeed] = useState<Record<SheetId, number>>({ form: 0, dup: 0, cats: 0, bak: 0, sync: 0, install: 0 })
  const show = (id: SheetId) => { setSeed((s) => ({ ...s, [id]: s[id] + 1 })); setOpen((o) => ({ ...o, [id]: true })) }
  const hide = (id: SheetId) => setOpen((o) => ({ ...o, [id]: false }))
  const closeAll = () => setOpen({ form: false, dup: false, cats: false, bak: false, sync: false, install: false })
  const anyOpen = Object.values(open).some(Boolean)

  const [edit, setEdit] = useState<Block | null>(null)
  const [formCat, setFormCat] = useState<string | null>(null)
  const [catsFromForm, setCatsFromForm] = useState(false)

  /* ---------- persistance + synchro ---------- */
  useEffect(() => { persist(S); applyAccent(S.acc) }, [S])
  const sync = useSync(S, setState)
  /** Toute modification faite par l'utilisateur passe par ici (déclenche la synchro). */
  const change = (next: State) => { setState(next); sync.touch() }
  const push = usePush(sync.connected)

  // Sur iPhone dans Safari (app non installée) : on explique une fois comment l'installer.
  useEffect(() => {
    if (!isIOS() || isStandalone()) return
    try { if (localStorage.getItem('heure.install')) return } catch { return }
    const t = window.setTimeout(() => {
      try { localStorage.setItem('heure.install', 'vu') } catch { /* */ }
      show('install')
    }, 3000)
    return () => clearTimeout(t)
  }, [])

  /* ---------- toast + annulation ---------- */
  const [toast, setToast] = useState<ToastState>({ msg: '', undo: null, on: false })
  const toastT = useRef(0)
  const notify = useCallback((msg: string, undo: (() => void) | null = null) => {
    setToast({ msg, undo, on: true })
    clearTimeout(toastT.current)
    toastT.current = window.setTimeout(() => setToast((t) => ({ ...t, on: false })), undo ? 6000 : 2600)
  }, [])
  const restorer = (prev: State) => () => change(prev)
  /** Modification utilisateur : quitte le mode « exemple » et propose d'annuler. */
  const commit = (next: State, msg: string) => {
    const prev = S
    change({ ...next, isSample: false })
    notify(msg, restorer(prev))
  }

  /* ---------- navigation ---------- */
  const pick = (d: number) => { setSel(d); buzz() }
  /** Jour suivant / précédent, en passant à la semaine voisine après dimanche / avant lundi. */
  const step = (dir: 1 | -1) => {
    const n = sel + dir
    if (n > 6) { setOff((o) => o + 1); setSel(0) }
    else if (n < 0) { setOff((o) => o - 1); setSel(6) }
    else setSel(n)
  }
  const swipe = (dir: 1 | -1) => { step(dir); buzz() }
  const goWeek = (n: number) => { setOff((o) => o + n); buzz() }
  const backToday = () => { setOff(0); setSel(today); buzz() }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const top = STACK.find((id) => open[id])
        if (top) hide(top)
        return
      }
      if (anyOpen || (e.target as HTMLElement).matches?.('input,textarea')) return
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, anyOpen, sel]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- créneaux ---------- */
  const openForm = (b?: Block) => {
    setEdit(b ?? null)
    if (b) setFormCat(b.c)
    show('form')
  }
  const submitBlock = (v: BlockInput) => {
    const { days, repeat, ...rest } = v
    // Répété : pas de semaine ; sinon rattaché à la semaine affichée
    const wPart = repeat ? {} : { w: wk }
    if (edit) {
      const d = days[0]
      commit({ ...S, blocks: S.blocks.map((x) => { if (x.id !== edit.id) return x; const { w: _w, ...base } = x; void _w; return { ...base, ...rest, d, ...wPart } }) }, 'Créneau modifié')
      setSel(d)
    } else {
      commit({ ...S, blocks: [...S.blocks, ...days.map((d) => ({ id: uid(), d, ...rest, ...wPart }))] }, days.length > 1 ? `Ajouté sur ${days.length} jours` : 'Créneau ajouté')
      if (!days.includes(sel)) setSel(Math.min(...days))
    }
    buzz()
    closeAll()
  }
  const deleteBlock = () => {
    if (!edit) return
    closeAll()
    commit({ ...S, blocks: S.blocks.filter((x) => x.id !== edit.id) }, 'Créneau supprimé')
  }

  /* ---------- dupliquer la journée ---------- */
  const duplicate = (targets: number[]) => {
    closeAll()
    if (!targets.length) return
    const src = ofDay(S, wk, sel)
    const add: Block[] = []
    for (const d of targets) for (const b of src) {
      if (!S.blocks.some((x) => x.d === d && inWeek(x, wk) && x.s === b.s && x.e === b.e && x.t === b.t)) add.push({ ...b, id: uid(), d })
    }
    const n = add.length
    commit({ ...S, blocks: [...S.blocks, ...add] }, `${plural(n, 'créneau')} copié${n > 1 ? 's' : ''}`)
  }

  /* ---------- catégories ---------- */
  const openCats = (fromForm: boolean) => { setCatsFromForm(fromForm); show('cats') }
  const saveCat = (ce: Category | null, n: string, c: string) => {
    if (ce) {
      commit({ ...S, cats: S.cats.map((x) => (x.id === ce.id ? { ...x, n, c } : x)) }, 'Catégorie modifiée')
    } else {
      const id = 'c' + uid()
      commit({ ...S, cats: [...S.cats, { id, n, c }] }, `« ${n} » ajoutée`)
      if (catsFromForm) setFormCat(id)
    }
    if (catsFromForm) hide('cats')
  }
  const deleteCat = (ce: Category) => {
    const n = S.blocks.filter((b) => b.c === ce.id).length
    commit(
      { ...S, cats: S.cats.filter((c) => c.id !== ce.id), blocks: S.blocks.filter((b) => b.c !== ce.id) },
      n ? `Catégorie et ${plural(n, 'créneau')} supprimés` : 'Catégorie supprimée',
    )
  }

  /* ---------- sauvegarde / actions ---------- */
  const importData = (raw: string): string | null => {
    let p: unknown
    try { p = JSON.parse(raw) } catch { return "Ce texte n'est pas une sauvegarde HEURE. valide." }
    if (!p || typeof p !== 'object' || !Array.isArray((p as { blocks?: unknown }).blocks)) return 'Il manque les créneaux dans ce texte.'
    const prev = S
    change(norm({ ...(p as object), isSample: false, acc: S.acc }, S.acc))
    closeAll()
    notify('Emploi du temps importé', restorer(prev))
    return null
  }
  const copyWeek = async () => {
    const a = dayDate(wk, 0), z = dayDate(wk, 6)
    const txt = `HEURE. Semaine du ${a.getDate()} ${MO[a.getMonth()]} au ${z.getDate()} ${MO[z.getMonth()]}\n` + DAYS.map((d, i) => {
      const l = ofDay(S, wk, i)
      const dd = dayDate(wk, i)
      return `\n${d} ${dd.getDate()} ${MO[dd.getMonth()]}${l.length ? ' (' + du(dayTot(S, wk, i)) + ')' : ''}\n` +
        (l.length ? l.map((b) => `  ${fm(b.s)}–${fm(b.e)}  ${b.t} · ${catOf(S, b.c).n}${b.n ? ' — ' + b.n : ''}`).join('\n') : '  Libre')
    }).join('\n')
    try { await navigator.clipboard.writeText(txt); notify('Semaine copiée') } catch { notify('Copie impossible ici') }
  }
  const reloadSample = () => { const prev = S; change(fresh(S.acc)); notify('Exemple rechargé', restorer(prev)) }
  const wipe = () => { const prev = S; change({ ...S, blocks: [], isSample: false }); notify('Créneaux effacés', restorer(prev)) }
  const setAccent = (a: AccentId) => { change({ ...S, acc: a }); buzz() }

  const d = dayDate(wk, sel)
  const dayBlocks = ofDay(S, wk, sel)
  const wa = dayDate(wk, 0), wz = dayDate(wk, 6)
  const range = `${wa.getDate()} ${MO[wa.getMonth()]} – ${wz.getDate()} ${MO[wz.getMonth()]}`
  const weekName = off === 0 ? 'Cette semaine' : off === 1 ? 'Semaine prochaine' : off === -1 ? 'Semaine dernière' : `Semaine du ${wa.getDate()} ${MO[wa.getMonth()]}`

  return (
    <>
      <Loader />
      <div className="app">
        <header className="hd">
          <Logo />
          <div className="r">
            <button className="sync tap" onClick={() => show('sync')} aria-label={`Synchronisation : ${SYNC_LABEL[sync.status][0]}`}>
              <i style={{ background: SYNC_LABEL[sync.status][1] }} /><span>{SYNC_LABEL[sync.status][0]}</span>
            </button>
            <button className="b a tap" onClick={() => openForm()}>Nouveau créneau</button>
          </div>
        </header>

        <section className="main">
          <div className="wk">
            <div>
              <h1>{sel === curDay ? "Aujourd'hui" : DAYS[sel]}</h1>
              <p>{DAYS[sel]} {d.getDate()} {MO[d.getMonth()]}</p>
            </div>
            {dayBlocks.length > 0 && <button className="b tap" onClick={() => show('dup')}>Dupliquer</button>}
          </div>
          <div className="wn">
            <button className="b tap" aria-label="Semaine précédente" onClick={() => goWeek(-1)}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="m15 6-6 6 6 6" /></svg>
            </button>
            <button className="wl tap" onClick={backToday} aria-label={off ? "Revenir à aujourd'hui" : weekName}>
              <b>{weekName}</b><small>{off ? "Toucher pour revenir à aujourd'hui" : range}</small>
            </button>
            <button className="b tap" aria-label="Semaine suivante" onClick={() => goWeek(1)}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="m9 6 6 6-6 6" /></svg>
            </button>
          </div>
          <DayPills S={S} wk={wk} sel={sel} today={curDay} onPick={pick} />
          <Hero S={S} wk={wk} sel={sel} today={curDay} now={now} />
          <Timeline S={S} wk={wk} sel={sel} today={curDay} now={now} onEdit={openForm} onNew={() => openForm()} onSwipe={swipe} />
          {S.isSample && <p className="note">Semaine d'exemple : touche un créneau pour le modifier, ou efface tout pour repartir de zéro.</p>}
        </section>

        <Side
          S={S} wk={wk} sel={sel} onPick={pick} onAccent={setAccent}
          onManageCats={() => openCats(false)} onCopy={copyWeek} onBackup={() => show('bak')}
          onSample={reloadSample} onWipe={wipe}
          reminders={<Reminders push={push} onInstall={() => show('install')} onSync={() => show('sync')} onEnabled={() => notify('Rappels activés')} />}
        />
      </div>

      <button className="fab tap" aria-label="Nouveau créneau" onClick={() => { buzz(); openForm() }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
      </button>

      <Sheet open={open.form} onClose={() => hide('form')} labelledBy="shT">
        <BlockForm
          key={seed.form} S={S} wk={wk} edit={edit} sel={sel} cat={formCat} setCat={setFormCat} focus={seed.form > 0}
          onSubmit={submitBlock} onDelete={deleteBlock} onCancel={closeAll} onNewCat={() => openCats(true)}
        />
      </Sheet>
      <Sheet open={open.dup} onClose={() => hide('dup')} labelledBy="dT">
        <DupSheet key={seed.dup} sel={sel} onCancel={closeAll} onConfirm={duplicate} />
      </Sheet>
      <Sheet open={open.cats} onClose={() => hide('cats')} labelledBy="cT" top>
        <CatsSheet key={seed.cats} S={S} wk={wk} fromForm={catsFromForm} onSave={saveCat} onDelete={deleteCat} onClose={() => hide('cats')} />
      </Sheet>
      <Sheet open={open.bak} onClose={() => hide('bak')} labelledBy="kT" top>
        <BackupSheet
          key={seed.bak} S={S} onClose={() => hide('bak')} onImport={importData}
          onCopied={(ok) => notify(ok ? 'Sauvegarde copiée' : 'Sélectionné : copie-le à la main')}
        />
      </Sheet>

      <Sheet open={open.sync} onClose={() => hide('sync')} labelledBy="yT" top>
        <SyncSheet
          key={seed.sync} connected={sync.connected} lastSync={sync.lastSync} focus={seed.sync > 0}
          onConnect={async (k) => { const e = await sync.connect(k); if (!e) notify('Appareil synchronisé'); return e }}
          onDisconnect={() => { sync.disconnect(); notify('Synchro désactivée sur cet appareil') }}
          onClose={() => hide('sync')}
        />
      </Sheet>

      <Sheet open={open.install} onClose={() => hide('install')} labelledBy="iT" top>
        <InstallSheet onClose={() => hide('install')} />
      </Sheet>

      <Toast toast={toast} onUndo={() => { toast.undo?.(); setToast((t) => ({ ...t, undo: null, on: false })) }} />
    </>
  )
}
