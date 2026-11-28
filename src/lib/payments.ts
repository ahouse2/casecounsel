import {
  lemonSqueezySetup,
  createCheckout,
  getSubscription,
  listSubscriptions,
  cancelSubscription,
} from '@lemonsqueezy/lemonsqueezy.js'

// Initialize SDK (server-side only — uses secret key)
export function initLemonSqueezy() {
  lemonSqueezySetup({
    apiKey: process.env.LEMONSQUEEZY_API_KEY || '',
    onError(error) {
      console.error('[LemonSqueezy]', error)
    },
  })
}

// Lemon Squeezy store/variant IDs — set after creating products in dashboard
export const LS_VARIANTS = {
  solo: process.env.LEMONSQUEEZY_VARIANT_SOLO || '',
  firm: process.env.LEMONSQUEEZY_VARIANT_FIRM || '',
} as const

export type PlanKey = keyof typeof LS_VARIANTS

// Create a checkout URL for a user
export async function createCheckoutUrl(
  variantId: string,
  userId: string,
  email: string
): Promise<string> {
  initLemonSqueezy()

  const storeId = process.env.LEMONSQUEEZY_STORE_ID || ''

  const { data, error } = await createCheckout(storeId, variantId, {
    checkoutOptions: {
      embed: false,
      media: true,
      logo: true,
    },
    checkoutData: {
      email,
      custom: { user_id: userId },
    },
    productOptions: {
      redirectUrl: process.env.APP_URL + '/dashboard?payment=success',
      receiptButtonText: 'Go to Dashboard',
      receiptThankYouNote: 'Welcome to CaseCounsel!',
    },
  })

  if (error) throw new Error('LemonSqueezy checkout error: ' + error.message)
  return data?.data?.attributes?.url ?? ''
}

// Webhook: verify and parse incoming events
export function verifyWebhookSignature(
  rawBody: string,
  signature: string
): boolean {
  const crypto = require('crypto')
  const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET || ''
  const hmac = crypto.createHmac('sha256', secret).update(rawBody).digest('hex')
  return crypto.timingSafeEqual(Buffer.from(hmac), Buffer.from(signature))
}

// Re-export SDK helpers for use in API routes
export {
  getSubscription,
  listSubscriptions,
  cancelSubscription,
  initLemonSqueezy as setup,
}
