import { FormEvent, useCallback, useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { CalendarPlus, Loader2, CalendarClock } from 'lucide-react'
import { toast } from 'sonner'
import { apiFetch, ApiError, useToken } from '../lib/api'

interface EventRow {
  id: string
  title: string
  description: string | null
  event_date: string
  event_time: string | null
  labels: string[]
}

function formatDate(iso: string): string {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export default function Timeline() {
  const { caseId } = useParams<{ caseId: string }>()
  const token = useToken()
  const navigate = useNavigate()

  const [events, setEvents] = useState<EventRow[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [description, setDescription] = useState('')
  const [labels, setLabels] = useState('')

  const load = useCallback(async () => {
    if (!token || !caseId) return
    setLoading(true)
    try {
      const d = await apiFetch<{ events: EventRow[] }>(
        `/api/events?caseId=${encodeURIComponent(caseId)}`,
        token,
      )
      setEvents(d.events)
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) navigate('/pricing', { replace: true })
      else toast.error(err instanceof Error ? err.message : 'Could not load the timeline.')
    } finally {
      setLoading(false)
    }
  }, [token, caseId, navigate])

  useEffect(() => {
    void load()
  }, [load])

  const add = async (e: FormEvent) => {
    e.preventDefault()
    if (saving) return
    if (!title.trim() || !date) {
      toast.error('An event needs a title and a date.')
      return
    }
    setSaving(true)
    try {
      await apiFetch('/api/events', token, {
        method: 'POST',
        body: JSON.stringify({
          caseId,
          title: title.trim(),
          eventDate: date,
          eventTime: time || undefined,
          description: description.trim() || undefined,
          labels: labels
            .split(',')
            .map((l) => l.trim())
            .filter(Boolean),
        }),
      })
      setTitle('')
      setDate('')
      setTime('')
      setDescription('')
      setLabels('')
      setOpen(false)
      toast.success('Event added.')
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not add the event.')
    } finally {
      setSaving(false)
    }
  }

  const field =
    'w-full rounded-lg border border-white/10 bg-casecounsel-navy px-3 py-2 text-white placeholder-casecounsel-muted outline-none focus:border-yellow-400/60'

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-white">Timeline</h2>
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-2 rounded-lg bg-yellow-400 px-3 py-2 text-sm font-medium text-casecounsel-navy transition-colors hover:bg-yellow-300"
        >
          <CalendarPlus className="h-4 w-4" />
          {open ? 'Close' : 'Add event'}
        </button>
      </div>

      {open && (
        <form
          onSubmit={add}
          className="mt-4 space-y-3 rounded-xl border border-white/10 bg-casecounsel-slate/60 p-4"
        >
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What happened"
            maxLength={300}
            className={field}
          />
          <div className="flex flex-wrap gap-3">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`${field} flex-1`}
            />
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className={`${field} flex-1`}
            />
          </div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detail, record cite, or note"
            rows={3}
            className={field}
          />
          <input
            value={labels}
            onChange={(e) => setLabels(e.target.value)}
            placeholder="Labels, comma separated"
            className={field}
          />
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-yellow-400 px-4 py-2 font-medium text-casecounsel-navy transition-colors hover:bg-yellow-300 disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save event
          </button>
        </form>
      )}

      <div className="mt-6">
        {loading ? (
          <p className="text-casecounsel-muted">Loading timeline...</p>
        ) : events.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/15 p-10 text-center">
            <CalendarClock className="mx-auto h-8 w-8 text-casecounsel-muted" />
            <p className="mt-3 text-casecounsel-muted">
              Nothing on this timeline yet.
            </p>
          </div>
        ) : (
          <ol className="relative space-y-4 border-l border-white/10 pl-6">
            {events.map((ev) => (
              <li key={ev.id} className="relative">
                <span className="absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full bg-yellow-400" />
                <div className="rounded-xl border border-white/10 bg-casecounsel-slate/60 p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-medium text-white">{ev.title}</span>
                    <span className="text-xs text-casecounsel-muted">
                      {formatDate(ev.event_date)}
                      {ev.event_time ? ` · ${ev.event_time.slice(0, 5)}` : ''}
                    </span>
                  </div>
                  {ev.description && (
                    <p className="mt-2 whitespace-pre-wrap text-sm text-white/80">
                      {ev.description}
                    </p>
                  )}
                  {ev.labels.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {ev.labels.map((l) => (
                        <span
                          key={l}
                          className="rounded-full bg-yellow-400/15 px-2 py-0.5 text-xs text-yellow-300"
                        >
                          {l}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}
