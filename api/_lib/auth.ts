// Server-side session verification.
//
// The client sends its BetterAuth session token as a bearer token. We check it
// against neon_auth.session directly, which is authoritative and avoids
// depending on an auth-server plugin or on cross-origin cookies.
import type { VercelRequest } from '@vercel/node'
import { neon } from '@neondatabase/serverless'

export interface SessionUser {
  id: string
  email: string
}

export function bearerToken(req: VercelRequest): string | null {
  const raw = req.headers.authorization
  const header = Array.isArray(raw) ? raw[0] : raw
  if (!header) return null
  const match = /^Bearer\s+(.+)$/i.exec(header.trim())
  return match ? match[1].trim() : null
}

/**
 * Resolve the caller from their session token.
 * Returns null when the token is missing, unknown or expired.
 */
export async function getUser(req: VercelRequest): Promise<SessionUser | null> {
  const token = bearerToken(req)
  if (!token) return null

  const dbUrl = process.env.DATABASE_URL
  if (!dbUrl) throw new Error('DATABASE_URL is not configured')
  const sql = neon(dbUrl)

  const rows = await sql`
    SELECT u.id::text AS id, u.email AS email
    FROM neon_auth.session s
    JOIN neon_auth."user" u ON u.id = s."userId"
    WHERE s.token = ${token}
      AND s."expiresAt" > now()
    LIMIT 1
  `
  if (rows.length === 0) return null
  const row = rows[0] as { id: string; email: string }
  return { id: row.id, email: row.email }
}
