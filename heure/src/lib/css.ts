import type { CSSProperties } from 'react'
/** Variables CSS en style inline : cv({ '--c': '#fff' }) */
export const cv = (o: Record<string, string>) => o as CSSProperties
