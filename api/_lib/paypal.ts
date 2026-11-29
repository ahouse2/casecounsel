// Server-only PayPal helpers. Never import this from src/.
const BASE = 'https://api-m.paypal.com'

function creds(): { id: string; secret: string } {
  const id = process.env.VITE_PAYPAL_CLIENT_ID || ''
  const secret = process.env.PAYPAL_CLIENT_SECRET || ''
  if (!id || !secret) throw new Error('PayPal credentials are not configured')
  return { id, secret }
}

export async function getAccessToken(): Promise<string> {
  const { id, secret } = creds()
  const basic = Buffer.from(`${id}:${secret}`).toString('base64')
  const res = await fetch(`${BASE}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  })
  if (!res.ok) throw new Error(`PayPal auth failed: ${res.status}`)
  const json = (await res.json()) as { access_token?: string }
  if (!json.access_token) throw new Error('PayPal auth returned no token')
  return json.access_token
}

/**
 * Verify a webhook callback really came from PayPal.
 * Returns false on any failure — never throws into the request path.
 */
export async function verifyWebhook(
  headers: Record<string, string | string[] | undefined>,
  event: unknown,
): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID
  if (!webhookId) return false

  const h = (k: string): string => {
    const v = headers[k]
    return Array.isArray(v) ? v[0] ?? '' : v ?? ''
  }

  try {
    const token = await getAccessToken()
    const res = await fetch(`${BASE}/v1/notifications/verify-webhook-signature`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        webhook_id: webhookId,
        auth_algo: h('paypal-auth-algo'),
        cert_url: h('paypal-cert-url'),
        transmission_id: h('paypal-transmission-id'),
        transmission_sig: h('paypal-transmission-sig'),
        transmission_time: h('paypal-transmission-time'),
        webhook_event: event,
      }),
    })
    if (!res.ok) return false
    const json = (await res.json()) as { verification_status?: string }
    return json.verification_status === 'SUCCESS'
  } catch {
    return false
  }
}

/** Map a PayPal plan id back to our internal plan key. */
export function planKeyFor(planId: string | undefined): 'solo' | 'firm' | null {
  if (!planId) return null
  if (planId === process.env.VITE_PAYPAL_PLAN_SOLO) return 'solo'
  if (planId === process.env.VITE_PAYPAL_PLAN_FIRM) return 'firm'
  return null
}
