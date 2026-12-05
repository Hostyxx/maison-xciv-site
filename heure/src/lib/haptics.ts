/** Petite vibration (8 ms) si l'appareil la supporte. iOS Safari l'ignore sans erreur. */
export function buzz(): void {
  try {
    navigator.vibrate?.(8)
  } catch {
    /* non supporté */
  }
}
