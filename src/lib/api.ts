import { useAuth } from '../hooks/useAuth'

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
    this.name = 'ApiError'
  }
}

/** Session token for calls to our own API, or null when signed out. */
export function useToken(): string | null {
  const { session } = useAuth()
  return (session as { token?: string } | null)?.token ?? null
}

export async function apiFetch<T>(
  path: string,
  token: string | null,
  init: RequestInit = {},
): Promise<T> {
  if (!token) throw new ApiError(401, 'Not signed in.')

  const res = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init.headers ?? {}),
    },
  })

  let payload: unknown = null
  try {
    payload = await res.json()
  } catch {
    // Non-JSON responses fall through to the status-based message below.
  }

  if (!res.ok) {
    const message =
      (payload as { error?: string } | null)?.error ??
      (res.status === 402
        ? 'An active subscription is required.'
        : 'Something went wrong. Try again.')
    throw new ApiError(res.status, message)
  }

  return payload as T
}
