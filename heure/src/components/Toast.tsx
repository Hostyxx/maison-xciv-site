export type ToastState = { msg: string; undo: (() => void) | null; on: boolean }

type Props = { toast: ToastState; onUndo: () => void }

export function Toast({ toast, onUndo }: Props) {
  return (
    <div className={`toast${toast.on ? ' on' : ''}`} role="status">
      <span>{toast.msg}</span>
      {toast.undo && <button onClick={onUndo}>Annuler</button>}
    </div>
  )
}
