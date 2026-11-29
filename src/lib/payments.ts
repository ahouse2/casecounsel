// Client-side PayPal configuration.
//
// SAFETY: everything in this file is inlined into the browser bundle by Vite.
// Only VITE_-prefixed values may appear here. Access tokens, the client
// secret and webhook verification live in api/_lib/paypal.ts and must never
// be imported from src/.

export { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js'

export const PAYPAL_CLIENT_ID = import.meta.env.VITE_PAYPAL_CLIENT_ID || ''

export const PAYPAL_PLANS = {
  solo: import.meta.env.VITE_PAYPAL_PLAN_SOLO || '',
  firm: import.meta.env.VITE_PAYPAL_PLAN_FIRM || '',
} as const

export type PlanKey = keyof typeof PAYPAL_PLANS

export interface PlanDetail {
  key: PlanKey
  name: string
  price: string
  cadence: string
  blurb: string
  features: string[]
}

export const PLAN_DETAILS: PlanDetail[] = [
  {
    key: 'solo',
    name: 'Solo',
    price: '$49',
    cadence: '/month',
    blurb: 'For the single practitioner.',
    features: [
      'Unlimited cases',
      'Timeline and evidence organiser',
      'Exhibit stamping and binders',
      'Document OCR and search',
      'Courtroom presentation mode',
    ],
  },
  {
    key: 'firm',
    name: 'Firm',
    price: '$99',
    cadence: '/month',
    blurb: 'For teams sharing a matter.',
    features: [
      'Everything in Solo',
      'Multi-seat access',
      'Shared case workspaces',
      'Role-based permissions',
      'Priority support',
    ],
  },
]

/** True when the build has real PayPal values compiled in. */
export function paypalConfigured(): boolean {
  return Boolean(PAYPAL_CLIENT_ID && PAYPAL_PLANS.solo && PAYPAL_PLANS.firm)
}
