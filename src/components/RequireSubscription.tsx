import { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { Scale } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useSubscription } from '../hooks/useSubscription'

/**
 * Set to false to open the app to signed-in users without a subscription,
 * for example to run a trial.
 */
export const ENFORCE_PAYWALL = true

function Splash() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-casecounsel-navy">
      <Scale className="h-8 w-8 animate-pulse text-yellow-400" />
    </div>
  )
}

export default function RequireSubscription({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth()
  const sub = useSubscription()

  if (authLoading || sub.loading) return <Splash />
  if (!user) return <Navigate to="/auth" replace />
  if (ENFORCE_PAYWALL && !sub.entitled) return <Navigate to="/pricing" replace />

  return <>{children}</>
}
