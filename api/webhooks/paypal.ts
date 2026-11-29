import type { VercelRequest, VercelResponse } from '@vercel/node'
import { neon } from '@neondatabase/serverless'
import { verifyWebhook, planKeyFor } from '../_lib/paypal'

interface PayPalEvent {
  id?: string
  event_type?: string
  resource?: {
    id?: string
    plan_id?: string
    custom_id?: string
    status?: string
    billing_agreement_id?: string
    billing_info?: { next_billing_time?: string }
  }
}

const SUBSCRIPTION_STATUS: Record<string, string> = {
  'BILLING.SUBSCRIPTION.ACTIVATED': 'ACTIVE',
  'BILLING.SUBSCRIPTION.CANCELLED': 'CANCELLED',
  'BILLING.SUBSCRIPTION.SUSPENDED': 'SUSPENDED',
  'BILLING.SUBSCRIPTION.EXPIRED': 'EXPIRED',
  'BILLING.SUBSCRIPTION.PAYMENT.FAILED': 'PAST_DUE',
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const event = req.body as PayPalEvent
  if (!event || typeof event !== 'object') {
    return res.status(400).json({ error: 'Malformed body' })
  }

  const ok = await verifyWebhook(req.headers, event)
  if (!ok) {
    // Unverified callers are rejected outright. Do not touch the database.
    return res.status(401).json({ error: 'Signature verification failed' })
  }

  const dbUrl = process.env.DATABASE_URL
  if (!dbUrl) {
    console.error('webhook: DATABASE_URL missing')
    return res.status(500).json({ error: 'Database not configured' })
  }
  const sql = neon(dbUrl)

  const eventId = event.id ?? ''
  const eventType = event.event_type ?? ''

  try {
    // Idempotency: PayPal redelivers. First writer wins; replays are no-ops.
    const inserted = await sql`
      INSERT INTO webhook_events (id, event_type, payload)
      VALUES (${eventId}, ${eventType}, ${JSON.stringify(event)}::jsonb)
      ON CONFLICT (id) DO NOTHING
      RETURNING id
    `
    if (inserted.length === 0) {
      return res.status(200).json({ ok: true, replay: true })
    }

    const r = event.resource ?? {}

    if (eventType in SUBSCRIPTION_STATUS) {
      const status = SUBSCRIPTION_STATUS[eventType]
      const subId = r.id
      const userId = r.custom_id
      const planKey = planKeyFor(r.plan_id)

      if (subId && userId && planKey) {
        await sql`
          INSERT INTO subscriptions
            (id, user_id, plan_id, plan_key, status, current_period_end, updated_at)
          VALUES
            (${subId}, ${userId}::uuid, ${r.plan_id}, ${planKey}, ${status},
             ${r.billing_info?.next_billing_time ?? null}, now())
          ON CONFLICT (id) DO UPDATE SET
            status = EXCLUDED.status,
            current_period_end = COALESCE(EXCLUDED.current_period_end,
                                          subscriptions.current_period_end),
            updated_at = now()
        `
      } else if (subId) {
        // Known subscription, incomplete payload: move status only.
        await sql`
          UPDATE subscriptions SET status = ${status}, updated_at = now()
          WHERE id = ${subId}
        `
      }
    } else if (eventType === 'PAYMENT.SALE.COMPLETED' && r.billing_agreement_id) {
      await sql`
        UPDATE subscriptions SET status = 'ACTIVE', updated_at = now()
        WHERE id = ${r.billing_agreement_id}
      `
    }

    return res.status(200).json({ ok: true })
  } catch (err) {
    console.error('webhook processing failed', eventType, err)
    // 500 asks PayPal to retry; the event row makes the retry idempotent.
    return res.status(500).json({ error: 'Processing failed' })
  }
}
