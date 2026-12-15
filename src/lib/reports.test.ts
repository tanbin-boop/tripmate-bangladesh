import { describe, expect, it } from 'vitest'
import { filterReportsByStatus, reportReasonLabel } from './reports'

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
