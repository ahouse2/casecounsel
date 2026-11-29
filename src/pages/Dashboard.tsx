import { FormEvent, useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FilePlus2, Loader2, FolderOpen } from 'lucide-react'
import { toast } from 'sonner'
import { apiFetch, ApiError, useToken } from '../lib/api'

interface CaseRow {
  id: string
  title: string
  practice_area: string
  status: string
  updated_at: string
  event_count: number
}

const AREAS = [
  { value: 'family', label: 'Family' },
  { value: 'personal_injury', label: 'Personal injury' },
  { value: 'employment', label: 'Employment' },
  { value: 'contract', label: 'Contract' },
]

export default function Dashboard() {
  const token = useToken()
  const navigate = useNavigate()

  const [cases, setCases] = useState<CaseRow[]>([])
  const [loading, setLoading] = useState(true)
  const [title, setTitle] = useState('')
  const [area, setArea] = useState('family')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const d = await apiFetch<{ cases: CaseRow[] }>('/api/cases', token)
      setCases(d.cases)
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) navigate('/pricing', { replace: true })
      else toast.error(err instanceof Error ? err.message : 'Could not load cases.')
    } finally {
      setLoading(false)
    }
  }, [token, navigate])

  useEffect(() => {
    void load()
  }, [load])

  const create = async (e: FormEvent) => {
    e.preventDefault()
    const t = title.trim()
    if (!t || saving) return
    setSaving(true)
    try {
      const d = await apiFetch<{ case: CaseRow }>('/api/cases', token, {
        method: 'POST',
        body: JSON.stringify({ title: t, practiceArea: area }),
      })
      setTitle('')
      toast.success('Case created.')
      navigate(`/case/${d.case.id}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not create the case.')
    } finally {
      setSaving(false)
    }
  }

  const field =
    'rounded-lg border border-white/10 bg-casecounsel-navy px-3 py-2 text-white placeholder-casecounsel-muted outline-none focus:border-yellow-400/60'

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <h1 className="text-2xl font-bold text-white">Cases</h1>

      <form onSubmit={create} className="mt-5 flex flex-wrap gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New case title"
          maxLength={200}
          className={`${field} min-w-[16rem] flex-1`}
        />
        <select value={area} onChange={(e) => setArea(e.target.value)} className={field}>
          {AREAS.map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={saving || !title.trim()}
          className="flex items-center gap-2 rounded-lg bg-yellow-400 px-4 py-2 font-medium text-casecounsel-navy transition-colors hover:bg-yellow-300 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <FilePlus2 className="h-4 w-4" />}
          Create
        </button>
      </form>

      <div className="mt-8">
        {loading ? (
          <p className="text-casecounsel-muted">Loading cases...</p>
        ) : cases.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/15 p-10 text-center">
            <FolderOpen className="mx-auto h-8 w-8 text-casecounsel-muted" />
            <p className="mt-3 text-casecounsel-muted">
              No cases yet. Create one above to start a timeline.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {cases.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => navigate(`/case/${c.id}`)}
                  className="w-full rounded-xl border border-white/10 bg-casecounsel-slate/60 p-4 text-left transition-colors hover:border-yellow-400/40"
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="font-medium text-white">{c.title}</span>
                    <span className="shrink-0 text-xs text-casecounsel-muted">
                      {c.event_count} {c.event_count === 1 ? 'event' : 'events'}
                    </span>
                  </div>
                  <span className="mt-1 block text-xs uppercase tracking-wider text-casecounsel-muted">
                    {c.practice_area.replace('_', ' ')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
