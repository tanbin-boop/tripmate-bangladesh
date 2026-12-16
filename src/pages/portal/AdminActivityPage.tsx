import { AlertCircle, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { usePageMeta } from '../../hooks/usePageMeta'
import { supabase } from '../../lib/supabase'

type AuditLog = {
  id: string
  admin_id: string | null
  action: string
  resource_type: string
  resource_id: string | null
  created_at: string
}

export function AdminActivityPage() {
  usePageMeta({ title: 'Admin activity', noindex: true })

  const [logs, setLogs] = useState<AuditLog[]>([])
  const [adminNames, setAdminNames] = useState<Map<string, string>>(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    Promise.all([
      supabase
        .from('admin_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100),
      supabase.from('profiles').select('id, full_name'),
    ]).then(([logsResult, profilesResult]) => {
      if (!active) return
      setLogs((logsResult.data ?? []) as AuditLog[])
      setAdminNames(
        new Map(
          ((profilesResult.data ?? []) as Array<{ id: string; full_name: string | null }>).map(
            (row) => [row.id, row.full_name?.trim() ? row.full_name : 'Unknown admin'],
          ),
        ),
      )
      setError(logsResult.error ? 'Could not load the activity log. Try again.' : '')
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [reloadKey])

  function refresh() {
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-accent">Admin · activity</span>
          <h1 className="mt-3 text-[clamp(1.8rem,3.5vw,2.7rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            Activity <span className="serif-accent text-accent">log.</span>
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
            A read-only record of admin actions — suspensions, guide decisions, and visibility
            changes — newest first.
          </p>
        </div>
        <button type="button" onClick={refresh} className="btn btn-light btn-sm w-fit">
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </button>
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
            <div key={item} className="h-16 animate-pulse rounded-[1.25rem] bg-surface/70" />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <div className="mt-5 rounded-[1.5rem] border border-dashed border-line bg-surface/60 p-8 text-center">
          <p className="text-[15px] font-extrabold tracking-[-0.03em]">No activity yet.</p>
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
            Admin actions like suspensions and guide decisions will appear here.
          </p>
        </div>
      ) : (
        <ul className="mt-5 grid gap-3">
          {logs.map((log) => (
            <li
              key={log.id}
              className="flex flex-col gap-1 rounded-[1.25rem] border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-ink">
                  <span className="text-accent">{log.action}</span>
                  <span className="font-medium text-muted">
                    {' '}
                    · {log.resource_type}
                    {log.resource_id ? ` · ${log.resource_id.slice(0, 8)}…` : ''}
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                  by {log.admin_id ? (adminNames.get(log.admin_id) ?? 'Unknown admin') : 'System'}
                </p>
              </div>
              <p className="shrink-0 text-[11px] text-muted">
                {new Date(log.created_at).toLocaleString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
