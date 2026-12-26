import { z } from 'zod'
import { supabase } from '@/shared/lib/supabase'
import {
  type Actions,
  day,
  defineAction,
  nothing,
  optionalText,
  reason,
  uuid,
} from './action'
import { brandId } from './brand'
import { listCards } from './cards'
import { chooseCashAccount } from './cash-accounts'
import { read, run } from './database'
import { earliest, saturdayOf, today, weekday } from './days'
import { listTailors } from './makers'
import { additionReason } from './pay-items'
import { listLines, showPayroll } from './payroll-overview'
import { closingWarnings, negativeTransfer } from './payroll-warnings'
import { confirmFirst, Rejection } from './rejection'
import { showTailorBooks } from './tailor-books'

const saturday = day.refine((value) => weekday(value) === 6, 'PAY_DATE_NOT_SATURDAY')
const amount = z.number().int().min(1).max(1_000_000_000)

function requireThisWeek(payOn: string) {
  if (payOn > saturdayOf(today())) throw new Rejection('PAY_DATE_IN_FUTURE')
}

export const payrollActions: Actions = {
  overview: defineAction(z.object({ payOn: saturday.nullish() }), ({ payOn }) =>
    showPayroll(payOn),
  ),
  tailor_options: defineAction(nothing, async () => ({ tailors: await listTailors() })),
  set_repayment: defineAction(
    z.object({
      lineId: uuid,
      payOn: saturday,
      amount: z.number().int().min(0).max(1_000_000_000),
      confirmed: z.boolean().default(false),
    }),
    async ({ lineId, payOn, amount: repayment, confirmed }) => {
      const line = (await listLines(payOn)).lines.find((open) => open.line_id === lineId)
      if (!line) throw new Rejection('PAYROLL_LINE_NOT_FOUND')
      if (line.wage_payment_id) throw new Rejection('PAYROLL_LOCKED')
      const transfer = line.transfer_amount + line.repayment - repayment
      confirmFirst(transfer < 0 ? [negativeTransfer(line, transfer)] : [], confirmed)
      await run(
        supabase.rpc('plan_repayment', {
          brand_id: await brandId(),
          worker_id: line.worker_id,
          pays_on: payOn,
          amount: repayment,
          is_confirmed: true,
        }),
      )
      return { id: lineId }
    },
  ),
  add_addition: defineAction(
    z.object({
      payOn: saturday,
      tailorId: uuid,
      kind: z.enum(['thr', 'bonus', 'other']),
      amount,
      notes: optionalText(180),
    }),
    async (input) => {
      requireThisWeek(input.payOn)
      await run(
        supabase.rpc('record_pay_adjustment', {
          brand_id: await brandId(),
          worker_id: input.tailorId,
          direction: 'addition',
          amount: input.amount,
          reason: additionReason(input.kind, input.notes),
          occurred_on: earliest(input.payOn, today()),
        }),
      )
      return { id: input.tailorId }
    },
  ),
  remove_addition: defineAction(z.object({ id: uuid, reason }), async (input) => {
    await run(
      supabase.rpc('void_pay_adjustment', {
        pay_adjustment_id: input.id,
        reason: input.reason,
      }),
    )
    return { id: input.id }
  }),
  lock: defineAction(
    z.object({ payOn: saturday, confirmed: z.boolean().default(false) }),
    async ({ payOn, confirmed }) => {
      const { isLocked, lines } = await listLines(payOn)
      if (isLocked) throw new Rejection('PAYROLL_LOCKED')
      confirmFirst(closingWarnings(lines), confirmed)
      await run(
        supabase.rpc('close_payroll', { brand_id: await brandId(), pays_on: payOn }),
      )
      return { payOn }
    },
  ),
  unlock: defineAction(z.object({ payOn: saturday, reason }), async (input) => {
    const reopened = await read(
      supabase.rpc('reopen_doubleco_payroll', {
        brand_id: await brandId(),
        pays_on: input.payOn,
        reason: input.reason,
      }),
    )
    if (reopened === 0) throw new Rejection('PAYROLL_NOT_LOCKED')
    return { payOn: input.payOn }
  }),
  mark_paid: defineAction(
    z.object({ lineId: uuid, payOn: saturday }),
    async ({ lineId, payOn }) => {
      const line = (await listLines(payOn)).lines.find((slip) => slip.line_id === lineId)
      if (!line) throw new Rejection('PAYROLL_LINE_NOT_FOUND')
      await run(
        supabase.rpc('pay_wages', {
          wage_payment_ids: [lineId],
          cash_account_id: (line.transfer_amount === 0
            ? null
            : await chooseCashAccount()) as string,
          paid_on: today(),
        }),
      )
      return { id: lineId }
    },
  ),
  unmark_paid: defineAction(z.object({ lineId: uuid, reason }), async (input) => {
    await run(
      supabase.rpc('undo_wage_paid', {
        wage_payment_id: input.lineId,
        reason: input.reason,
      }),
    )
    return { id: input.lineId }
  }),
  move_cards: defineAction(
    z.object({ numbers: z.array(z.string()).min(1).max(500), payOn: saturday }),
    async ({ numbers, payOn }) => {
      requireThisWeek(payOn)
      const { cards } = await listCards({ numbers, status: 'all', page_size: 500 })
      await run(
        supabase.rpc('move_cards_to_payday', {
          brand_id: await brandId(),
          sewing_card_ids: cards.map((card) => card.id),
          pays_on: payOn,
        }),
      )
      return { count: cards.length }
    },
  ),
  set_samples: defineAction(
    z.object({
      payOn: saturday,
      tailorId: uuid,
      high: z.number().int().min(0).max(1000),
      low: z.number().int().min(0).max(1000),
    }),
    async ({ payOn, tailorId, high, low }) => {
      requireThisWeek(payOn)
      await run(
        supabase.rpc('save_doubleco_samples', {
          brand_id: await brandId(),
          worker_id: tailorId,
          occurred_on: earliest(payOn, today()),
          high,
          low,
        }),
      )
      return { payOn }
    },
  ),
  tailor_history: defineAction(
    z.object({ tailorId: uuid.nullish(), from: day, to: day }),
    showTailorBooks,
  ),
  decide_deduction: defineAction(
    z.object({
      id: uuid,
      decision: z.enum(['deduct', 'waive']),
      notes: optionalText(300),
    }),
    async ({ id, decision, notes }) => {
      await run(
        supabase.rpc('decide_deduction', {
          deduction_proposal_id: id,
          decision,
          ...(notes ? { note: notes } : {}),
        }),
      )
      return { id }
    },
  ),
}
