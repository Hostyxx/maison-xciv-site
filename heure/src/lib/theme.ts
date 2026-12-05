export type AccentId = 'bleu' | 'rose' | 'orange' | 'noir'

export const ACCENTS: ReadonlyArray<{ id: AccentId; c: string; n: string }> = [
  { id: 'bleu', c: '#2B59FF', n: 'Bleu' },
  { id: 'rose', c: '#EE2F8A', n: 'Rose' },
  { id: 'orange', c: '#FF4F12', n: 'Orange' },
  { id: 'noir', c: '#0a0a0a', n: 'Noir' },
]

export const isAccent = (v: unknown): v is AccentId => ACCENTS.some((a) => a.id === v)

export function applyAccent(acc: AccentId): void {
  document.documentElement.dataset.acc = acc
}
