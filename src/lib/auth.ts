// BetterAuth client (Neon Auth provider)
// Drop-in replacement for the former @supabase/supabase-js auth API surface

import { createAuthClient } from 'better-auth/client'

const authUrl = import.meta.env.VITE_BETTER_AUTH_URL || 'http://localhost:3000/api/auth'

export const authClient = createAuthClient({ baseURL: authUrl })

// Re-export a supabase-compatible shape so useAuth.tsx needs minimal changes
export const supabase = {
  auth: {
    getSession: async () => {
      const session = await authClient.getSession()
      return { data: { session: session.data?.session ?? null } }
    },
    onAuthStateChange: (cb: (event: string, session: any) => void) => {
      // BetterAuth doesn't have a push subscription; poll on focus
      const handler = () => {
        authClient.getSession().then(({ data }) => cb('SIGNED_IN', data?.session ?? null))
      }
      window.addEventListener('focus', handler)
      return { data: { subscription: { unsubscribe: () => window.removeEventListener('focus', handler) } } }
    },
    signInWithPassword: async ({ email, password }: { email: string; password: string }) => {
      const result = await authClient.signIn.email({ email, password })
      return { error: result.error ?? null }
    },
    signUp: async ({ email, password }: { email: string; password: string }) => {
      const result = await authClient.signUp.email({ email, password, name: email.split('@')[0] })
      return { error: result.error ?? null }
    },
    signOut: async () => {
      await authClient.signOut()
    },
  },
}
