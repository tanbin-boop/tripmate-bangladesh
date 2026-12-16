import { AlertCircle, Ban, CalendarDays, Phone, RefreshCw, Search, Undo2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/auth'
import { useToast } from '../../components/ui/toast'
import { usePageMeta } from '../../hooks/usePageMeta'
import {
  canSuspend,
  fetchAdminUsers,
  filterUsers,
  setAccountStatus,
} from '../../lib/admin'
import type { AdminUser } from '../../lib/admin'
import { roleLabel } from '../../lib/roles'

function statusTone(status: AdminUser['account_status']) {
  if (status === 'active') return 'bg-lime-soft text-brand'
  if (status === 'suspended') return 'bg-clay/10 text-clay'
  return 'bg-line text-muted'
}

export function AdminUsersPage() {
  usePageMeta({ title: 'Traveller accounts', noindex: true })

  const { user } = useAuth()
  const { notify } = useToast()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [query, setQuery] = useState('')
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    fetchAdminUsers().then((result) => {
      if (!active) return
      setUsers(result.data ?? [])
      setError(result.error ?? '')
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [reloadKey])

  const visible = useMemo(() => filterUsers(users, query), [users, query])

  function refresh() {
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  async function changeStatus(target: AdminUser, status: 'active' | 'suspended') {
    setBusyId(target.id)
    setError('')
    try {
      const result = await setAccountStatus(target.id, status, user?.id ?? null)
      if (result.error) {
        setError(result.error)
        return
      }
      setUsers((current) =>
        current.map((entry) =>
          entry.id === target.id ? { ...entry, account_status: status } : entry,
        ),
      )
      setConfirmingId(null)
      notify(status === 'suspended' ? 'Account suspended.' : 'Account restored.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-accent">Admin · travellers</span>
          <h1 className="mt-3 text-[clamp(1.8rem,3.5vw,2.7rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            Traveller <span className="serif-accent text-accent">accounts.</span>
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
            Search registered travellers by name or phone. Suspended accounts cannot make new
            guide bookings.
          </p>
        </div>
        <button type="button" onClick={refresh} className="btn btn-light btn-sm w-fit">
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </button>
      </div>

      <div className="field-shell mt-6 flex items-center gap-2">
        <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name or phone…"
          aria-label="Search travellers by name or phone"
          className="field-control"
        />
      </div>

      {error ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-clay/10 px-4 py-3.5 text-[12.5px] text-clay">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            {error}
          </span>
          <button type="button" onClick={refresh} className="font-bold underline underline-offset-2">
            Try again
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="mt-5 grid gap-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-28 animate-pulse rounded-[1.25rem] bg-surface/70" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-5 rounded-[1.5rem] border border-dashed border-line bg-surface/60 p-8 text-center">
          <p className="text-[15px] font-extrabold tracking-[-0.03em]">No travellers found.</p>
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
            {query ? 'Try a different name or phone number.' : 'Registered travellers will appear here.'}
          </p>
        </div>
      ) : (
        <ul className="mt-5 grid gap-3">
          {visible.map((entry) => {
            const busy = busyId === entry.id
            const confirming = confirmingId === entry.id
            return (
              <li
                key={entry.id}
                className="flex flex-col gap-3 rounded-[1.25rem] border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:gap-4"
              >
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-lime-soft text-[18px] font-extrabold text-brand">
                  {(entry.full_name?.trim().charAt(0) || '?').toUpperCase()}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-[14px] font-extrabold tracking-[-0.025em]">
                      {entry.full_name?.trim() || 'Unnamed traveller'}
                    </p>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-2xs font-bold tracking-[0.1em] uppercase ${statusTone(entry.account_status)}`}
                    >
                      {entry.account_status}
                    </span>
                    {entry.roles.map((role) => (
                      <span
                        key={role}
                        className="inline-flex rounded-full bg-canvas px-2.5 py-1 text-2xs font-bold tracking-[0.1em] text-muted uppercase ring-1 ring-line"
                      >
                        {roleLabel(role)}
                      </span>
                    ))}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3 w-3" aria-hidden="true" />
                      {entry.phone || 'No phone'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3 w-3" aria-hidden="true" />
                      Joined{' '}
                      {new Date(entry.created_at).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {entry.account_status === 'suspended' ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void changeStatus(entry, 'active')}
                      className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Restore
                    </button>
                  ) : confirming ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void changeStatus(entry, 'suspended')}
                        className="btn btn-sm bg-clay text-white disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Confirm suspend
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmingId(null)}
                        className="btn btn-light btn-sm disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={busy || !canSuspend(entry, user?.id)}
                      title={canSuspend(entry, user?.id) ? undefined : 'You cannot suspend this account'}
                      onClick={() => setConfirmingId(entry.id)}
                      className="btn btn-light btn-sm text-clay disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                      Suspend
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
