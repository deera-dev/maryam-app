import { z } from 'zod'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { SalaryItem, SalaryLineKind } from './salary-requests'

const texts = messages.salary
const highest = 1_000_000_000
const longestName = 60

export type PartRow = { label: string; amount: string }
export type SalaryPart = { kind: SalaryLineKind; label: string | null; amount: number }

export function readRows(typed: string): PartRow[] {
  try {
    const rows: unknown = JSON.parse(typed)
    return Array.isArray(rows)
      ? rows.map((row) => ({
          label: String(row?.label ?? ''),
          amount: String(row?.amount ?? ''),
        }))
      : []
  } catch {
    return []
  }
}

export function writeRows(rows: PartRow[]) {
  return JSON.stringify(rows.map(({ label, amount }) => ({ label, amount })))
}

const isFilled = ({ label, amount }: PartRow) => label.trim() !== '' || amount !== ''

export function checkRow({ label, amount }: PartRow) {
  if (!isFilled({ label, amount })) return {}
  return {
    ...(label.trim() === '' || label.trim().length > longestName
      ? { label: texts.checkPartName }
      : {}),
    ...(Number(amount) > 0 && Number(amount) <= highest
      ? {}
      : { amount: messages.payAdjustment.checkAmount }),
  }
}

function toParts(typed: string, kind: SalaryLineKind): SalaryPart[] {
  return readRows(typed)
    .filter(isFilled)
    .map(({ label, amount }) => ({ kind, label: label.trim(), amount: Number(amount) }))
}

type Typed = { base: string; allowances: string; fixed_deductions: string }

export function sumParts({ base, allowances, fixed_deductions }: Typed) {
  const sum = (typed: string) =>
    readRows(typed).reduce((total, { amount }) => total + Number(amount), 0)
  return Number(base) + sum(allowances) - sum(fixed_deductions)
}

const rowsRule = z
  .string()
  .refine(
    (typed) => readRows(typed).every((row) => Object.keys(checkRow(row)).length === 0),
    texts.checkParts,
  )

export const partRules = z
  .object({
    starts_month: z.string().min(1),
    base: z
      .string()
      .refine((typed) => Number(typed) <= highest, messages.payAdjustment.checkAmount),
    allowances: rowsRule,
    fixed_deductions: rowsRule,
  })
  .superRefine((values, context) => {
    if (sumParts(values) >= 0) return
    context.addIssue({
      code: 'custom',
      path: ['fixed_deductions'],
      message: texts.overDeducted,
    })
  })
  .transform(({ starts_month, base, allowances, fixed_deductions }) => ({
    starts_month,
    components: [
      ...(Number(base) > 0
        ? [{ kind: 'base', label: null, amount: Number(base) } as const]
        : []),
      ...toParts(allowances, 'allowance'),
      ...toParts(fixed_deductions, 'fixed_deduction'),
    ] as SalaryPart[],
  }))

export type PartInput = z.input<typeof partRules>
export type PartOutput = z.output<typeof partRules>

export function fromItems(startsMonth: string, items: SalaryItem[]): PartInput {
  const rowsOf = (kind: SalaryLineKind) =>
    writeRows(
      items
        .filter((item) => item.kind === kind)
        .map(({ label, amount }) => ({ label: label ?? '', amount: String(amount) })),
    )
  return {
    starts_month: startsMonth,
    base: String(items.find(({ kind }) => kind === 'base')?.amount ?? ''),
    allowances: rowsOf('allowance'),
    fixed_deductions: rowsOf('fixed_deduction'),
  }
}

export function describeRows(typed: string) {
  return readRows(typed)
    .map(({ label, amount }) => `${label} ${formatRupiah(Number(amount))}`)
    .join(', ')
}
