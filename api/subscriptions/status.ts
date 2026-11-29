import type { VercelRequest, VercelResponse } from '@vercel/node'
import { neon } from '@neondatabase/serverless'
import { getUser } from '../_lib/auth'

const ENTITLING = ['ACTIVE']

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  let user
  try {
    user = await getUser(req)
  } catch (err) {
    console.error('status: session lookup failed', err)
    return res.status(500).json({ error: 'Session lookup failed' })
  }
  if (!user) return res.status(401).json({ error: 'Not authenticated' })

  try {
    const sql = neon(process.env.DATABASE_URL as string)
    const rows = await sql`
      SELECT id, plan_key, status, current_period_end
      FROM public.subscriptions
      WHERE user_id = ${user.id}::uuid
      ORDER BY (status = 'ACTIVE') DESC, updated_at DESC
      LIMIT 1
    `
    if (rows.length === 0) {
      return res.status(200).json({ entitled: false, plan: null, status: null })
    }
    const s = rows[0] as {
      id: string
      plan_key: string
      status: string
      current_period_end: string | null
    }
    return res.status(200).json({
      entitled: ENTITLING.includes(s.status),
      plan: s.plan_key,
      status: s.status,
      currentPeriodEnd: s.current_period_end,
    })
  } catch (err) {
    console.error('status: query failed', err)
    return res.status(500).json({ error: 'Lookup failed' })
  }
}
