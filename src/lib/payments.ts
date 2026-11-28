// PayPal payments integration
// Frontend: @paypal/react-paypal-js
// Backend: PayPal REST API (subscriptions)

export { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js'

// Public client ID — safe to expose to browser
export const PAYPAL_CLIENT_ID = import.meta.env.VITE_PAYPAL_CLIENT_ID || ''

// Subscription plan IDs — created in PayPal dashboard
export const PAYPAL_PLANS = {
  solo: import.meta.env.VITE_PAYPAL_PLAN_SOLO || '',
  firm: import.meta.env.VITE_PAYPAL_PLAN_FIRM || '',
} as const

export type PlanKey = keyof typeof PAYPAL_PLANS

// ── Server-side helpers ────────────────────────────────────────────────────

async function getAccessToken(): Promise<string> {
  const auth = Buffer.from(
    `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
  ).toString('base64')
  const res = await fetch('https://api-m.paypal.com/v1/oauth2/token', {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  })
  const { access_token } = await res.json()
  return access_token
}

// Create a subscription and return its ID (pass to PayPal hosted page)
export async function createSubscription(planId: string, userId: string): Promise<string> {
  const token = await getAccessToken()
  const appUrl = process.env.APP_URL || 'https://casecounsel.vercel.app'
  const res = await fetch('https://api-m.paypal.com/v1/billing/subscriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      plan_id: planId,
      custom_id: userId,
      application_context: {
        brand_name: 'CaseCounsel',
        return_url: `${appUrl}/dashboard?payment=success`,
        cancel_url: `${appUrl}/pricing?payment=cancelled`,
        user_action: 'SUBSCRIBE_NOW',
      },
    }),
  })
  const sub = await res.json()
  if (!sub.id) throw new Error(`PayPal error: ${JSON.stringify(sub)}`)
  return sub.id
}

// Verify an incoming webhook event
export async function verifyWebhook(
  webhookId: string,
  headers: Record<string, string>,
  body: string
): Promise<boolean> {
  const token = await getAccessToken()
  const res = await fetch('https://api-m.paypal.com/v1/notifications/verify-webhook-signature', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      webhook_id: webhookId,
      auth_algo: headers['paypal-auth-algo'],
      cert_url: headers['paypal-cert-url'],
      transmission_id: headers['paypal-transmission-id'],
      transmission_sig: headers['paypal-transmission-sig'],
      transmission_time: headers['paypal-transmission-time'],
      webhook_event: JSON.parse(body),
    }),
  })
  const { verification_status } = await res.json()
  return verification_status === 'SUCCESS'
}
