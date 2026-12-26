import type { AppError } from '@/shared/types/errors'

const codes: Record<string, string> = {
  '23505': 'DUPLICATE',
  '23514': 'INVALID_INPUT',
  '22P02': 'INVALID_INPUT',
  '42501': 'FORBIDDEN',
  CT003: 'NO_FABRIC_LEFT',
  CT005: 'WORK_ORDER_CANCELLED',
  CT006: 'TAKEN_OUT_OF_RANGE',
  CT008: 'WORK_ORDER_IN_STOCK',
  DS001: 'NEW_NAME_NEEDS_ADMIN',
  DS002: 'PRODUCT_CATEGORY_MISSING',
  DS003: 'WORK_ORDER_HAS_CARDS',
  DS004: 'WORK_ORDER_HAS_PAID_CARDS',
  IN001: 'INSPECTED_OUT_OF_RANGE',
  IN002: 'INVALID_AMOUNT',
  IN003: 'INSPECTION_EXCEEDS_QUANTITY',
  IN004: 'INSPECTION_NOT_FOUND',
  IN005: 'INSPECTION_NOT_FOUND',
  IN006: 'CARD_IN_FINISHING',
  KJ001: 'WORK_ORDER_HAS_CARDS',
  KJ002: 'WAGE_RATE_MISSING',
  KJ003: 'TAILOR_NOT_ACTIVE',
  KJ004: 'TAKEN_OUT_OF_RANGE',
  KJ005: 'CARDS_REQUIRED',
  KJ006: 'QUANTITY_EXCEEDS_CUT',
  KJ007: 'CARD_CANCELLED',
  KJ008: 'TAILOR_REQUIRED',
  KJ009: 'CARD_ALREADY_SUBMITTED',
  KJ010: 'SUBMITTED_OUT_OF_RANGE',
  KJ011: 'CARD_NOT_INCOMPLETE',
  KJ012: 'CARD_NOT_SUBMITTED',
  KJ013: 'CARD_ALREADY_INSPECTED',
  KJ014: 'PAYROLL_LOCKED',
  KJ015: 'INVALID_AMOUNT',
  PC003: 'REASON_REQUIRED',
  TW001: 'JUST_RECORDED_BY_SOMEONE_ELSE',
  PD001: 'WORK_ORDER_PHOTO_INVALID',
  WG001: 'RATE_IN_THE_PAST',
  WG002: 'RATE_ALREADY_ACTIVE',
  WO001: 'WORK_ORDER_CANCELLED',
  WO002: 'WORK_ORDER_ALREADY_CUT',
  WO003: 'WORK_ORDER_SIZES_REQUIRED',
  WP001: 'ENTRY_IN_LOCKED_PAYROLL',
  WP002: 'DATE_IN_FUTURE',
  WP003: 'REPAYMENT_ABOVE_BALANCE',
  WP004: 'CASH_ACCOUNT_REQUIRED',
  WP005: 'NOT_FOUND',
  WP006: 'ADVANCE_ALREADY_REPAID',
  WP007: 'PAY_DATE_IN_FUTURE',
  WP009: 'PAYROLL_CHANGED',
  WP010: 'NOTHING_TO_PAY',
  WP011: 'PAYROLL_LINE_ALREADY_PAID',
  WP012: 'PAYROLL_LINE_NOT_PAID',
}

export class Rejection extends Error {
  readonly code: string
  readonly details: unknown

  constructor(code: string, details?: unknown) {
    super(code)
    this.code = code
    this.details = details
  }
}

export class Unreachable extends Error {}
export class SignedOut extends Error {}

type DatabaseError = { code?: string; message: string }

export function rejectionOf(error: DatabaseError, known: Record<string, string> = {}) {
  const code = error.code ?? ''
  if (code === '') return new Unreachable(error.message)
  if (code.startsWith('PGRST3')) return new SignedOut(error.message)
  const translated = known[code] ?? codes[code]
  return translated ? new Rejection(translated) : new Error(`${code}: ${error.message}`)
}

export function confirmFirst(warnings: object[], confirmed: boolean) {
  if (warnings.length > 0 && !confirmed) {
    throw new Rejection('CONFIRMATION_REQUIRED', { warnings })
  }
}

export function appErrorOf(error: unknown): AppError {
  if (error instanceof Rejection) {
    return {
      kind: 'business',
      code: error.code,
      message: error.code,
      details: error.details,
    }
  }
  if (error instanceof Unreachable) return { kind: 'network', message: error.message }
  if (error instanceof SignedOut) {
    return { kind: 'unauthorized', message: error.message }
  }
  const message = error instanceof Error ? error.message : 'An unexpected error occurred'
  return { kind: 'unknown', message, cause: error }
}
