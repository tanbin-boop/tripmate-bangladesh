import { describe, expect, it } from 'vitest'
import { BD_DISTRICT_GROUPS, BD_DISTRICTS } from './bdDistricts'

describe('Bangladesh district data', () => {
  it('contains all 64 districts without duplicates', () => {
    expect(BD_DISTRICTS).toHaveLength(64)
    expect(new Set(BD_DISTRICTS).size).toBe(64)
  })

  it('covers all eight divisions', () => {
    expect(BD_DISTRICT_GROUPS).toHaveLength(8)
    expect(BD_DISTRICT_GROUPS.map((group) => group.division)).toContain('Sylhet')
  })
})
