// Request guards for data endpoints.
//
// This is the real paywall. The client-side gate in
// src/components/RequireSubscription.tsx only decides what the UI offers;
// enforcement has to happen here, where the data actually lives.
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { neon } from '@neondatabase/serverless'
import { getUser, type SessionUser } from './auth'

/** Statuses that grant access. Keep in step with api/subscriptions/status.ts. */
const ENTITLING = ['ACTIVE']

/**
 * Set to false to let any signed-in user reach the data endpoints, for
 * example to run a trial. The client-side counterpart is ENFORCE_PAYWALL in
 * src/components/RequireSubscription.tsx; change both together.
 */
const ENFORCE_PAYWALL = true

export function db() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not configured')
  return neon(url)
}

/**
 * Resolve the caller and confirm they may use the product.
 * Writes the error response and returns null when they may not, so callers
 * can simply `if (!user) return`.
 */
export async function requireSubscriber(
  req: VercelRequest,
  res: VercelResponse,
): Promise<SessionUser | null> {
  let user: SessionUser | null
  try {
    user = await getUser(req)
  } catch (err) {
    console.error('guard: session lookup failed', err)
    res.status(500).json({ error: 'Session lookup failed' })
    return null
  }

  if (!user) {
    res.status(401).json({ error: 'Not authenticated' })
    return null
  }

  if (!ENFORCE_PAYWALL) return user

  try {
    const sql = db()
    const rows = await sql`
      SELECT 1 FROM public.subscriptions
      WHERE user_id = ${user.id}::uuid
        AND status = ANY(${ENTITLING})
      LIMIT 1
    `
    if (rows.length === 0) {
      res.status(402).json({ error: 'Subscription required' })
      return null
    }
  } catch (err) {
    console.error('guard: entitlement check failed', err)
    res.status(500).json({ error: 'Entitlement check failed' })
    return null
  }

  return user
}

/** Trim a string field and enforce a maximum length. */
export function str(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  const t = value.trim()
  if (!t || t.length > max) return null
  return t
}
