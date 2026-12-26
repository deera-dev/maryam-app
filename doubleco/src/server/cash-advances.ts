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
import { listBalances } from './advance-balances'
import { brandId } from './brand'
import { chooseCashAccount } from './cash-accounts'
import { type Enums, find, read, run } from './database'
import { today } from './days'
import { confirmFirst, Rejection } from './rejection'

const listMovements = async (workerId: string) =>
  read(
    supabase
      .from('cash_advance_movements')
      .select(
        'id, kind, amount, occurred_on, note, cash_account_id, wage_payment_id, wage_payments(pays_on)',
      )
      .eq('brand_id', await brandId())
      .eq('worker_id', workerId)
      .is('voided_at', null)
      .order('occurred_on', { ascending: false })
      .order('created_at', { ascending: false }),
  )

const typeOf = (kind: Enums['cash_advance_kind']) =>
  kind === 'opening' ? 'opening_balance' : kind

async function showLedger(tailorId: string) {
  const [balances, movements] = await Promise.all([
    listBalances(),
    listMovements(tailorId),
  ])
  const tailor = balances.find((balance) => balance.tailorId === tailorId)
  if (!tailor) throw new Rejection('TAILOR_NOT_FOUND')
  return {
    tailor,
    today: today(),
    entries: movements.map((movement) => {
      const isOnSlip = movement.wage_payment_id !== null
      const isGiven = movement.kind === 'advance' && movement.cash_account_id !== null
      return {
        id: movement.id,
        type: typeOf(movement.kind),
        amount: movement.amount,
        entryOn: movement.occurred_on,
        notes: movement.note,
        givenOn: isGiven ? movement.occurred_on : null,
        payOn: movement.wage_payments?.pays_on ?? null,
        isPayrollLocked: isOnSlip,
        isEditable: !isOnSlip && movement.kind !== 'write_off',
        isDeletable: !isOnSlip,
      }
    }),
  }
}

const entry = z.object({
  tailorId: uuid,
  amount: z.number().int().min(1).max(1_000_000_000),
  entryOn: day,
  notes: optionalText(300),
  confirmed: z.boolean().default(false),
  given: z.boolean().default(false),
})

async function listDuplicates(input: z.output<typeof entry>) {
  const same = (await listMovements(input.tailorId)).filter(
    (movement) =>
      movement.kind === 'advance' &&
      movement.amount === input.amount &&
      movement.occurred_on === input.entryOn,
  )
  return same.map(({ id }) => ({ code: 'DUPLICATE_CASH_ADVANCE', entry_id: id }))
}

async function recordEntry(
  kind: 'advance' | 'repayment',
  input: z.output<typeof entry>,
  cashAccountId: string | null,
) {
  await run(
    supabase.rpc('record_cash_advance', {
      brand_id: await brandId(),
      worker_id: input.tailorId,
      kind,
      amount: input.amount,
      occurred_on: input.entryOn,
      ...(cashAccountId ? { cash_account_id: cashAccountId } : {}),
      ...(input.notes ? { note: input.notes } : {}),
    }),
  )
  return { id: input.tailorId }
}

async function correctEntry(input: {
  id: string
  amount: number
  entryOn: string
  notes: string | null
  reason: string
  given?: boolean | null | undefined
}) {
  const movement = await find(
    supabase
      .from('cash_advance_movements')
      .select('kind, cash_account_id')
      .eq('id', input.id)
      .maybeSingle(),
  )
  if (!movement) throw new Rejection('CASH_ADVANCE_ENTRY_NOT_FOUND')
  const wasGiven = movement.cash_account_id !== null
  const needsCash =
    movement.kind === 'repayment' ||
    (movement.kind === 'advance' && (input.given ?? wasGiven))
  await run(
    supabase.rpc('correct_doubleco_advance', {
      cash_advance_movement_id: input.id,
      amount: input.amount,
      occurred_on: input.entryOn,
      note: input.notes ?? '',
      cash_account_id: (needsCash
        ? (movement.cash_account_id ?? (await chooseCashAccount()))
        : null) as string,
      reason: input.reason,
    }),
  )
  return { id: input.id }
}

export const cashAdvanceActions: Actions = {
  overview: defineAction(nothing, async () => {
    const balances = await listBalances()
    const tailors = balances.filter(
      (tailor) => tailor.status === 'active' || tailor.balance !== 0,
    )
    return {
      tailors,
      totalBalance: tailors.reduce((sum, { balance }) => sum + Math.max(balance, 0), 0),
      today: today(),
    }
  }),
  ledger: defineAction(z.object({ tailorId: uuid }), ({ tailorId }) =>
    showLedger(tailorId),
  ),
  record_advance: defineAction(entry, async (input) => {
    confirmFirst(await listDuplicates(input), input.confirmed)
    return recordEntry('advance', input, input.given ? await chooseCashAccount() : null)
  }),
  record_repayment: defineAction(entry, async (input) =>
    recordEntry('repayment', input, await chooseCashAccount()),
  ),
  update_entry: defineAction(
    entry
      .pick({ amount: true, entryOn: true, notes: true })
      .extend({ id: uuid, reason, given: z.boolean().nullish() }),
    correctEntry,
  ),
  delete_entry: defineAction(z.object({ id: uuid, reason }), async (input) => {
    await run(
      supabase.rpc('void_cash_advance', {
        cash_advance_movement_id: input.id,
        reason: input.reason,
      }),
    )
    return { id: input.id }
  }),
}
