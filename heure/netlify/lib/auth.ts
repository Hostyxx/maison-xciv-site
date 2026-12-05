import { createHash, timingSafeEqual } from 'node:crypto'

const digest = (s: string) => createHash('sha256').update(s, 'utf8').digest()

/**
 * Vérifie la clé personnelle (en-tête Authorization: Bearer <clé>) contre HEURE_CLE.
 * Retourne une Response d'erreur, ou null si l'accès est autorisé.
 */
export function checkKey(req: Request): Response | null {
  const expected = Netlify.env.get('HEURE_CLE') ?? ''
  if (expected.length < 16) return Response.json({ error: 'not_configured' }, { status: 503 })
  const got = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  // Comparaison à temps constant sur des empreintes de même longueur
  if (!got || !timingSafeEqual(digest(got), digest(expected))) {
    return Response.json({ error: 'unauthorized' }, { status: 401 })
  }
  return null
}
