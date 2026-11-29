import { useEffect, useState } from 'react'
import { useAuth } from './useAuth'
import type { PlanKey } from '../lib/payments'

export interface SubscriptionState {
  loading: boolean
  entitled: boolean
  plan: PlanKey | null
  status: string | null
}

const EMPTY: SubscriptionState = {
  loading: false,
  entitled: false,
  plan: null,
  status: null,
}

/**
 * Current user's subscription, as reported by the server.
 *
 * This drives what the UI offers. It is not an access control boundary:
 * anything that must actually be protected has to be checked server-side at
 * the point the data is read or written.
 */
export function useSubscription(): SubscriptionState {
  const { session, loading: authLoading } = useAuth()
  const [state, setState] = useState<SubscriptionState>({ ...EMPTY, loading: true })

  const token = (session as { token?: string } | null)?.token ?? null

  useEffect(() => {
    if (authLoading) {
      setState({ ...EMPTY, loading: true })
      return
    }
    if (!token) {
      setState(EMPTY)
      return
    }

    let cancelled = false
    setState({ ...EMPTY, loading: true })

    fetch('/api/subscriptions/status', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled) return
        setState({
          loading: false,
          entitled: Boolean(d?.entitled),
          plan: (d?.plan as PlanKey) ?? null,
          status: (d?.status as string) ?? null,
        })
      })
      .catch(() => {
        if (!cancelled) setState(EMPTY)
      })

    return () => {
      cancelled = true
    }
  }, [token, authLoading])

  return state
}
