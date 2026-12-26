import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { Shift } from '@/shared/print/print-shifts'

const texts = messages.printing
const stepSize = 0.5
const furthest = 20

const limit = (value: number) => Math.min(furthest, Math.max(-furthest, value))

export function move(shift: Shift, step: Shift): Shift {
  return {
    top: limit(shift.top + step.top * stepSize),
    left: limit(shift.left + step.left * stepSize),
  }
}

export function describeShift({ top, left }: Shift) {
  const parts = [
    top === 0 ? null : { amount: top, text: top < 0 ? texts.toTop : texts.toBottom },
    left === 0 ? null : { amount: left, text: left < 0 ? texts.toLeft : texts.toRight },
  ]
    .filter((part) => part !== null)
    .map(({ amount, text }) => text.replace('{amount}', formatNumber(Math.abs(amount))))
  return parts.length === 0 ? texts.notShifted : `${texts.shifted} ${parts.join(', ')}`
}
