import type { VercelRequest, VercelResponse } from '@vercel/node'
import { requireSubscriber, db, str } from './_lib/guard'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DATE = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^\d{2}:\d{2}$/

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const user = await requireSubscriber(req, res)
  if (!user) return

  const sql = db()

  const caseId =
    req.method === 'GET'
      ? (Array.isArray(req.query.caseId) ? req.query.caseId[0] : req.query.caseId) ?? ''
      : String(((req.body ?? {}) as Record<string, unknown>).caseId ?? '')

  if (!UUID.test(caseId)) {
    return res.status(400).json({ error: 'A valid caseId is required.' })
  }

  try {
    // Ownership check. Without this, a valid session could read or write
    // another user's case simply by supplying its id.
    const owned = await sql`
      SELECT 1 FROM public.cases
      WHERE id = ${caseId}::uuid AND user_id = ${user.id}::uuid
      LIMIT 1
    `
    if (owned.length === 0) {
      return res.status(404).json({ error: 'Case not found.' })
    }

    if (req.method === 'GET') {
      const rows = await sql`
        SELECT id, title, description, event_date, event_time, labels, created_at
        FROM public.events
        WHERE case_id = ${caseId}::uuid
        ORDER BY event_date ASC, event_time ASC NULLS FIRST, created_at ASC
        LIMIT 1000
      `
      return res.status(200).json({ events: rows })
    }

    const body = (req.body ?? {}) as Record<string, unknown>
    const title = str(body.title, 300)
    if (!title) {
      return res.status(400).json({ error: 'An event title is required (max 300 characters).' })
    }

    const eventDate = typeof body.eventDate === 'string' ? body.eventDate : ''
    if (!DATE.test(eventDate)) {
      return res.status(400).json({ error: 'eventDate must be formatted YYYY-MM-DD.' })
    }

    const rawTime = typeof body.eventTime === 'string' ? body.eventTime.trim() : ''
    if (rawTime && !TIME.test(rawTime)) {
      return res.status(400).json({ error: 'eventTime must be formatted HH:MM.' })
    }

    const description = typeof body.description === 'string' ? body.description.trim() : ''
    const labels = Array.isArray(body.labels)
      ? body.labels.filter((l): l is string => typeof l === 'string' && l.trim().length > 0)
          .map((l) => l.trim())
          .slice(0, 20)
      : []

    const rows = await sql`
      INSERT INTO public.events
        (case_id, user_id, title, description, event_date, event_time, labels)
      VALUES
        (${caseId}::uuid, ${user.id}::uuid, ${title},
         ${description || null}, ${eventDate}::date,
         ${rawTime || null}::time, ${labels})
      RETURNING id, title, description, event_date, event_time, labels, created_at
    `
    await sql`UPDATE public.cases SET updated_at = now() WHERE id = ${caseId}::uuid`
    return res.status(201).json({ event: rows[0] })
  } catch (err) {
    console.error('events: request failed', err)
    return res.status(500).json({ error: 'Request failed' })
  }
}
