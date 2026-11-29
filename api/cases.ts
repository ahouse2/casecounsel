import type { VercelRequest, VercelResponse } from '@vercel/node'
import { requireSubscriber, db, str } from './_lib/guard'

const PRACTICE_AREAS = ['family', 'personal_injury', 'employment', 'contract']

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const user = await requireSubscriber(req, res)
  if (!user) return

  const sql = db()

  try {
    if (req.method === 'GET') {
      const rows = await sql`
        SELECT c.id, c.title, c.practice_area, c.status, c.created_at, c.updated_at,
               (SELECT count(*) FROM public.events e WHERE e.case_id = c.id)::int AS event_count
        FROM public.cases c
        WHERE c.user_id = ${user.id}::uuid
          AND c.status <> 'archived'
        ORDER BY c.updated_at DESC
        LIMIT 200
      `
      return res.status(200).json({ cases: rows })
    }

    const body = (req.body ?? {}) as Record<string, unknown>
    const title = str(body.title, 200)
    if (!title) {
      return res.status(400).json({ error: 'A case title is required (max 200 characters).' })
    }

    const area = typeof body.practiceArea === 'string' ? body.practiceArea : 'family'
    if (!PRACTICE_AREAS.includes(area)) {
      return res.status(400).json({ error: 'Unknown practice area.' })
    }

    const rows = await sql`
      INSERT INTO public.cases (user_id, title, practice_area)
      VALUES (${user.id}::uuid, ${title}, ${area})
      RETURNING id, title, practice_area, status, created_at, updated_at
    `
    return res.status(201).json({ case: rows[0] })
  } catch (err) {
    console.error('cases: request failed', err)
    return res.status(500).json({ error: 'Request failed' })
  }
}
