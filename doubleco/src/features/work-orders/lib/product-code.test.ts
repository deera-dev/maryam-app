import { describe, expect, it } from 'vitest'
import { cutterInitial, fabricCodeOf } from '@/features/work-orders/lib/product-code'

describe('product code', () => {
  it('starts with the first letter of the cutter', () => {
    expect(cutterInitial('  ali ')).toBe('A')
    expect(cutterInitial('')).toBe('')
  })

  it('ends with the fabric code, also for a repeated cut', () => {
    expect(fabricCodeOf('W-133-BLS')).toBe('BLS')
    expect(fabricCodeOf('W-133-BLS_2')).toBe('BLS')
    expect(fabricCodeOf('GAMIS')).toBe('')
  })
})
