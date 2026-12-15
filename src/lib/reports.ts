import { supabase } from './supabase'

export type ReportReasonCode =
  | 'unsafe_behavior'
  | 'misleading_listing'
  | 'harassment'
  | 'overcharging'
  | 'no_show'
  | 'other'

export const REPORT_REASONS: Array<{ code: ReportReasonCode; label: string }> = [
  { code: 'unsafe_behavior', label: 'Felt unsafe' },
  { code: 'misleading_listing', label: 'Misleading listing' },
  { code: 'harassment', label: 'Harassment' },
  { code: 'overcharging', label: 'Overcharging' },
  { code: 'no_show', label: "Guide didn't show up" },
  { code: 'other', label: 'Other' },
]

export function reportReasonLabel(code: string): string {
  return REPORT_REASONS.find((reason) => reason.code === code)?.label ?? 'Other'
}

export function filterReportsByStatus<T extends { status: string }>(
  reports: T[],
  status: string,
): T[] {
  if (status === 'all') return reports
  return reports.filter((report) => report.status === status)
}

export type ReportStatus = 'reviewing' | 'resolved' | 'dismissed'

/**
 * Build the reports-row patch for a status change.
 * Notes are only written when provided (never silently cleared);
 * resolved metadata is stamped on resolve/dismiss and cleared on reviewing.
 */
export function buildReportPatch(
  status: ReportStatus,
  notes: string,
  adminId: string | null,
): Record<string, unknown> {
  const patch: Record<string, unknown> = { status }
  const trimmed = notes.trim()
  if (trimmed) patch.resolution_notes = trimmed

  if (status === 'resolved' || status === 'dismissed') {
    patch.resolved_by = adminId
    patch.resolved_at = new Date().toISOString()
  } else {
    patch.resolved_by = null
    patch.resolved_at = null
  }

  return patch
}

export async function fetchGuideUserId(guideProfileId: string): Promise<string | null> {
  const { data } = await supabase
    .from('guide_profiles')
    .select('user_id')
    .eq('id', guideProfileId)
    .maybeSingle()
  return data?.user_id ?? null
}

export type ReportRow = {
  id: string
  reporter_id: string
  target_type: string
  target_id: string
  reason: string
  details: string | null
  status: string
  resolution_notes: string | null
  resolved_by: string | null
  resolved_at: string | null
  created_at: string
}

export type AdminReport = ReportRow & {
  reporterName: string
  guideName: string | null
  guideUserId: string | null
  guideIsHidden: boolean
}

export async function submitGuideReport(
  guideProfileId: string,
  reasonCode: ReportReasonCode,
  details: string,
) {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { error: 'Log in to report a guide.' }
  }

  const ownerId = await fetchGuideUserId(guideProfileId)
  if (ownerId !== null && ownerId === user.id) {
    return { error: 'You cannot report your own profile.' }
  }

  const { error } = await supabase.from('reports').insert({
    reporter_id: user.id,
    target_type: 'guide',
    target_id: guideProfileId,
    reason: reasonCode,
    details: details.trim() || null,
    status: 'open',
  })

  if (error) {
    return { error: 'Could not send this report. Try again.' }
  }
  return { error: null }
}

export async function fetchAdminReports() {
  const [reportsResult, profilesResult, guidesResult] = await Promise.all([
    supabase.from('reports').select('*').order('created_at', { ascending: false }),
    supabase.from('profiles').select('id, full_name'),
    supabase.from('guide_profiles').select('id, display_name, user_id, is_hidden'),
  ])

  if (reportsResult.error) {
    return { data: null, error: 'Could not load reports. Try again.' }
  }
  if (profilesResult.error) {
    return { data: null, error: 'Could not load reporter names. Try again.' }
  }
  if (guidesResult.error) {
    return { data: null, error: 'Could not load guide names. Try again.' }
  }

  const reporterNames = new Map(
    ((profilesResult.data ?? []) as Array<{ id: string; full_name: string | null }>).map(
      (row) => [row.id, row.full_name?.trim() ? row.full_name : 'Unknown traveller'],
    ),
  )
  const guides = new Map(
    (
      (guidesResult.data ?? []) as Array<{
        id: string
        display_name: string
        user_id: string
        is_hidden: boolean
      }>
    ).map((guide) => [guide.id, guide] as const),
  )

  const data = ((reportsResult.data ?? []) as ReportRow[]).map((report) => {
    const guide = report.target_type === 'guide' ? guides.get(report.target_id) : undefined
    return {
      ...report,
      reporterName: reporterNames.get(report.reporter_id) ?? 'Unknown traveller',
      guideName: guide?.display_name ?? null,
      guideUserId: guide?.user_id ?? null,
      guideIsHidden: guide?.is_hidden ?? false,
    }
  })
  return { data, error: null }
}

export async function updateReportStatus(
  reportId: string,
  status: ReportStatus,
  notes: string,
  adminId: string | null,
) {
  const patch = buildReportPatch(status, notes, adminId)

  const { error } = await supabase.from('reports').update(patch).eq('id', reportId)
  if (error) {
    return { error: 'Could not update this report. Try again.' }
  }
  return { error: null }
}

export async function setGuideHidden(
  guideProfileId: string,
  hidden: boolean,
  adminId: string | null,
) {
  const { error } = await supabase
    .from('guide_profiles')
    .update({ is_hidden: hidden })
    .eq('id', guideProfileId)

  if (error) {
    return { error: 'Could not update this guide profile. Try again.' }
  }

  try {
    await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: 'guide.visibility.update',
      resource_type: 'guide_profile',
      resource_id: guideProfileId,
      after_value: { is_hidden: hidden },
    })
  } catch {
    // Best-effort audit only.
  }

  return { error: null }
}
