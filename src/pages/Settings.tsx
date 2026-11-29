import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useSubscription } from '../hooks/useSubscription'

const PLAN_LABEL: Record<string, string> = { solo: 'Solo', firm: 'Firm' }

export default function Settings() {
  const { user } = useAuth()
  const sub = useSubscription()

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-white">Settings</h1>

      <section className="mt-6 max-w-xl rounded-xl border border-white/10 bg-casecounsel-slate/60 p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-casecounsel-muted">
          Account
        </h2>
        <p className="mt-2 text-white">{user?.email ?? 'Not signed in'}</p>
      </section>

      <section className="mt-4 max-w-xl rounded-xl border border-white/10 bg-casecounsel-slate/60 p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-casecounsel-muted">
          Billing
        </h2>

        {sub.loading ? (
          <p className="mt-2 text-casecounsel-muted">Checking subscription...</p>
        ) : sub.plan ? (
          <>
            <p className="mt-2 text-white">
              {PLAN_LABEL[sub.plan] ?? sub.plan} &mdash;{' '}
              <span className={sub.entitled ? 'text-green-400' : 'text-yellow-400'}>
                {sub.status}
              </span>
            </p>
            <p className="mt-2 text-sm text-casecounsel-muted">
              Manage or cancel this subscription from your PayPal account.
            </p>
          </>
        ) : (
          <>
            <p className="mt-2 text-casecounsel-muted">No active subscription.</p>
            <Link
              to="/pricing"
              className="mt-3 inline-block rounded-lg bg-yellow-400 px-4 py-2 text-sm font-medium text-casecounsel-navy transition-colors hover:bg-yellow-300"
            >
              View plans
            </Link>
          </>
        )}
      </section>
    </div>
  )
}
