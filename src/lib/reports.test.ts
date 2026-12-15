import { describe, expect, it } from 'vitest'
import { buildReportPatch, filterReportsByStatus, reportReasonLabel } from './reports'

describe('reportReasonLabel', () => {
  it('labels known codes and falls back to Other', () => {
    expect(reportReasonLabel('unsafe_behavior')).toBe('Felt unsafe')
    expect(reportReasonLabel('no_show')).toBe("Guide didn't show up")
    expect(reportReasonLabel('bogus')).toBe('Other')
    expect(reportReasonLabel('')).toBe('Other')
  })
})

describe('filterReportsByStatus', () => {
  const reports = [
    { id: 'r1', status: 'open' },
    { id: 'r2', status: 'resolved' },
  ]

  it("'all' returns everything; a status filters exactly", () => {
    expect(filterReportsByStatus(reports, 'all')).toHaveLength(2)
    expect(filterReportsByStatus(reports, 'open')).toHaveLength(1)
  })
})

describe('buildReportPatch', () => {
  it('reviewing saves a provided note and clears resolved metadata', () => {
    expect(buildReportPatch('reviewing', 'note', 'admin-1')).toEqual({
      status: 'reviewing',
      resolution_notes: 'note',
      resolved_by: null,
      resolved_at: null,
    })
  })

  it('reviewing without a note leaves resolution_notes unset (never clears)', () => {
    const patch = buildReportPatch('reviewing', '   ', 'admin-1')
    expect('resolution_notes' in patch).toBe(false)
    expect(patch.resolved_by).toBeNull()
  })

  it('resolved stamps the resolver and keeps a provided note', () => {
    const patch = buildReportPatch('resolved', '  handled  ', 'admin-1')
    expect(patch.status).toBe('resolved')
    expect(patch.resolution_notes).toBe('handled')
    expect(patch.resolved_by).toBe('admin-1')
    expect(typeof patch.resolved_at).toBe('string')
  })

  it('resolved without a note leaves resolution_notes unset', () => {
    const patch = buildReportPatch('dismissed', '   ', 'admin-1')
    expect('resolution_notes' in patch).toBe(false)
  })
})
