import { Link, useNavigate } from 'react-router-dom'
import { Scale, Check } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../hooks/useAuth'
import {
  PayPalScriptProvider,
  PayPalButtons,
  PAYPAL_CLIENT_ID,
  PAYPAL_PLANS,
  PLAN_DETAILS,
  paypalConfigured,
  type PlanDetail,
} from '../lib/payments'

function PlanCard({
  plan,
  userId,
  onDone,
}: {
  plan: PlanDetail
  userId: string | null
  onDone: () => void
}) {
  const planId = PAYPAL_PLANS[plan.key]
  const featured = plan.key === 'firm'

  return (
    <div
      className={`flex flex-col rounded-2xl border p-6 ${
        featured
          ? 'border-yellow-400/50 bg-casecounsel-slate'
          : 'border-white/10 bg-casecounsel-slate/60'
      }`}
    >
      <h2 className="text-lg font-semibold text-white">{plan.name}</h2>
      <p className="mt-1 text-sm text-casecounsel-muted">{plan.blurb}</p>

      <div className="mt-4 flex items-baseline gap-1">
        <span className="text-4xl font-bold text-white">{plan.price}</span>
        <span className="text-casecounsel-muted">{plan.cadence}</span>
      </div>

      <ul className="mt-6 flex-1 space-y-2">
        {plan.features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm text-white/80">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-yellow-400" />
            {f}
          </li>
        ))}
      </ul>

      <div className="mt-6">
        {!userId ? (
          <Link
            to="/auth"
            className="block rounded-lg bg-yellow-400 px-4 py-2.5 text-center font-medium text-casecounsel-navy transition-colors hover:bg-yellow-300"
          >
            Sign in to subscribe
          </Link>
        ) : (
          <PayPalButtons
            style={{ layout: 'vertical', shape: 'rect', label: 'subscribe' }}
            createSubscription={(_data, actions) =>
              actions.subscription.create({
                plan_id: planId,
                custom_id: userId,
              })
            }
            onApprove={async () => {
              toast.success(
                `${plan.name} subscription started. Access activates once PayPal confirms.`,
              )
              onDone()
            }}
            onError={() => {
              toast.error('PayPal could not complete that. No charge was made.')
            }}
            onCancel={() => {
              toast.message('Checkout cancelled.')
            }}
          />
        )}
      </div>
    </div>
  )
}

export default function Pricing() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const configured = paypalConfigured()

  return (
    <div className="min-h-screen bg-casecounsel-navy px-6 py-12 text-white">
      <div className="mx-auto max-w-4xl">
        <Link to="/" className="mb-10 inline-flex items-center gap-2">
          <Scale className="h-7 w-7 text-yellow-400" />
          <span className="text-xl font-bold">CaseCounsel</span>
        </Link>

        <h1 className="text-3xl font-bold">Plans</h1>
        <p className="mt-2 text-casecounsel-muted">
          Billed monthly. Cancel any time from your PayPal account.
        </p>

        {!configured ? (
          <p className="mt-8 rounded-lg border border-yellow-400/30 bg-yellow-400/10 p-4 text-sm text-yellow-200">
            Checkout is unavailable in this build: PayPal configuration is missing.
          </p>
        ) : (
          <PayPalScriptProvider
            options={{
              clientId: PAYPAL_CLIENT_ID,
              vault: true,
              intent: 'subscription',
            }}
          >
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {PLAN_DETAILS.map((p) => (
                <PlanCard
                  key={p.key}
                  plan={p}
                  userId={user?.id ?? null}
                  onDone={() => navigate('/?payment=success')}
                />
              ))}
            </div>
          </PayPalScriptProvider>
        )}
      </div>
    </div>
  )
}
