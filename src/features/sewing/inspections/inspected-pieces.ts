import type { CardColor, InspectedLine, Outcome } from './inspection-requests'

export type Fault = {
  id: string
  color: string
  outcome: Exclude<Outcome, 'passed'>
  reason: string
  quantity: string
}

const wholeNumber = /^\d{1,6}$/
const count = (typed: string) =>
  wholeNumber.test(typed.trim()) ? Number(typed) : Number.NaN

export function newFault(color: string): Fault {
  return { id: crypto.randomUUID(), color, outcome: 'repair', reason: '', quantity: '' }
}

export function countPieces(
  colors: CardColor[],
  checked: Record<string, string>,
  faults: Fault[],
) {
  return colors.map(({ id, remaining }) => {
    const looked = count(checked[id] ?? String(remaining))
    const faulty = faults
      .filter((fault) => fault.color === id)
      .reduce((sum, { quantity }) => sum + count(quantity || '0'), 0)
    return {
      id,
      looked,
      passed: looked - faulty,
      isWhole: looked === remaining,
      isValid: looked <= remaining && looked >= faulty,
    }
  })
}

export function toLines(
  counted: ReturnType<typeof countPieces>,
  faults: Fault[],
): InspectedLine[] {
  const passed = counted
    .filter((color) => color.passed > 0)
    .map((color) => ({
      sewing_card_item_id: color.id,
      outcome: 'passed' as const,
      reject_reason_id: null,
      quantity: color.passed,
    }))
  const faulty = faults.map(({ color, outcome, reason, quantity }) => ({
    sewing_card_item_id: color,
    outcome,
    reject_reason_id: reason,
    quantity: count(quantity),
  }))
  return [...passed, ...faulty]
}

export function isFilled({ reason, quantity }: Fault) {
  return reason !== '' && count(quantity) > 0
}
