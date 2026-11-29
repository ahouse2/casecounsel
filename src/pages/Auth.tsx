import { FormEvent, useState } from 'react'
import { Navigate, useNavigate, Link } from 'react-router-dom'
import { Scale, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../hooks/useAuth'

type Mode = 'signin' | 'signup'

const MIN_PASSWORD = 8

function messageFor(err: unknown): string {
  const m = (err as { message?: string } | null)?.message
  return m && m.trim() ? m : 'That did not work. Check your details and try again.'
}

export default function Auth() {
  const { user, loading, signIn, signUp } = useAuth()
  const navigate = useNavigate()

  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  if (!loading && user) return <Navigate to="/" replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return

    const addr = email.trim()
    if (!addr || !password) {
      toast.error('Enter an email address and a password.')
      return
    }
    if (mode === 'signup' && password.length < MIN_PASSWORD) {
      toast.error(`Password must be at least ${MIN_PASSWORD} characters.`)
      return
    }

    setBusy(true)
    try {
      const { error } =
        mode === 'signin' ? await signIn(addr, password) : await signUp(addr, password)

      if (error) {
        toast.error(messageFor(error))
        return
      }
      navigate('/', { replace: true })
    } catch (err) {
      toast.error(messageFor(err))
    } finally {
      setBusy(false)
    }
  }

  const switchMode = () => {
    setMode((m) => (m === 'signin' ? 'signup' : 'signin'))
    setPassword('')
  }

  const field =
    'w-full rounded-lg border border-white/10 bg-casecounsel-navy px-3 py-2.5 text-white placeholder-casecounsel-muted outline-none transition-colors focus:border-yellow-400/60'

  return (
    <div className="flex min-h-screen items-center justify-center bg-casecounsel-navy px-6 py-12">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2">
          <Scale className="h-8 w-8 text-yellow-400" />
          <span className="text-xl font-bold text-white">CaseCounsel</span>
        </Link>

        <div className="rounded-2xl border border-white/10 bg-casecounsel-slate/60 p-6">
          <h1 className="text-xl font-semibold text-white">
            {mode === 'signin' ? 'Sign in' : 'Create your account'}
          </h1>
          <p className="mt-1 text-sm text-casecounsel-muted">
            {mode === 'signin'
              ? 'Welcome back.'
              : `Use at least ${MIN_PASSWORD} characters for your password.`}
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm text-white/80">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={field}
                placeholder="you@firm.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm text-white/80">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                required
                minLength={mode === 'signup' ? MIN_PASSWORD : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={field}
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-yellow-400 px-4 py-2.5 font-medium text-casecounsel-navy transition-colors hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <button
            type="button"
            onClick={switchMode}
            className="mt-5 w-full text-sm text-casecounsel-muted transition-colors hover:text-white"
          >
            {mode === 'signin'
              ? "Don't have an account? Create one"
              : 'Already have an account? Sign in'}
          </button>
        </div>

        <p className="mt-6 text-center text-sm text-casecounsel-muted">
          <Link to="/pricing" className="transition-colors hover:text-white">
            See plans and pricing
          </Link>
        </p>
      </div>
    </div>
  )
}
