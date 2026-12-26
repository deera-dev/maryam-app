import { supabase } from '@/shared/lib/supabase'
import { brandId } from './brand'
import { byCode } from './codes'
import { type Enums, read } from './database'
import { addDays, saturdayOf, today } from './days'
import { categoryOf } from './levels'
import { listTailors } from './makers'
import {
  countSamples,
  isSample,
  listPayItems,
  type PayItem,
  readAddition,
} from './pay-items'

const readLines = (brand_id: string, pays_on: string) =>
  read(supabase.rpc('list_payroll', { brand_id, pays_on, sort: 'code' }))
export type PayrollLine = Awaited<ReturnType<typeof readLines>>[number]

export async function listLines(payOn: string) {
  const lines = await readLines(await brandId(), payOn)
  const slips = lines.filter((line) => line.wage_payment_id !== null)
  return { isLocked: slips.length > 0, lines: slips.length > 0 ? slips : lines }
}

async function listSlips(payOn: string) {
  return read(
    supabase
      .from('wage_payments')
      .select('id, created_at, paid_at')
      .eq('brand_id', await brandId())
      .eq('pays_on', payOn)
      .is('voided_at', null),
  )
}

const sum = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0)

function showCards(items: PayItem[]) {
  return items
    .filter((item) => item.kind === 'card')
    .map((item) => ({
      number: item.title ?? '-',
      quantity: item.quantity ?? 0,
      wage: item.amount,
      category: categoryOf(item.level ?? ('medium' as Enums['wage_level'])),
      submittedOn: item.handed_in_on,
      incomplete: item.is_incomplete ?? false,
      productCode: item.code ?? '-',
      sizeName: item.size_name ?? '-',
      colorName: null,
    }))
}

function showLine(
  line: PayrollLine,
  items: PayItem[],
  slip: { paid_at: string | null } | undefined,
  isSampleMaker: boolean,
) {
  const finishing = {
    id: line.line_id,
    kind: 'other',
    amount: line.finishing_wage,
    notes: `Upah finishing ${line.finishing_pieces} pcs`,
    isFixed: true,
  }
  const cutting = {
    id: `${line.line_id}-cutting`,
    kind: 'other',
    amount: line.cutting_wage,
    notes: `Upah potong ${line.cutting_pieces} pcs`,
    isFixed: true,
  }
  return {
    id: line.line_id,
    tailorId: line.worker_id,
    code: line.worker_code,
    name: line.worker_name,
    account: line.has_account
      ? {
          provider: line.account_provider ?? '',
          number: line.account_number ?? '',
          holder: line.account_holder ?? '',
        }
      : null,
    grossWage: line.sewing_wage,
    advanceRepayment: line.repayment,
    deductionTotal: line.deductions,
    additionTotal: line.additions + line.finishing_wage + line.cutting_wage,
    newAdvanceTotal: line.new_advances,
    transferAmount: line.transfer_amount,
    advanceBalance: slip ? line.balance_after : line.balance_after + line.repayment,
    status: line.status === 'paid' ? 'paid' : 'draft',
    paidAt: slip?.paid_at ?? null,
    pieces: line.pieces,
    cards: showCards(items),
    isSampleMaker,
    samples: countSamples(items),
    additions: [
      ...(line.finishing_wage > 0 ? [finishing] : []),
      ...(line.cutting_wage > 0 ? [cutting] : []),
      ...items
        .filter((item) => item.kind === 'addition' && !isSample(item))
        .map(readAddition),
    ],
    deductions: items
      .filter((item) => ['defect', 'deduction', 'cutting_deduction'].includes(item.kind))
      .map((item) => ({
        id: item.id,
        quantity: item.quantity ?? 0,
        amount: item.amount,
        cardNumber: item.title ?? '-',
      })),
    newAdvances: items
      .filter((item) => item.kind === 'advance')
      .map((item) => ({ id: item.id, amount: item.amount, entryOn: item.day })),
  }
}

async function listPendingDeductions() {
  const proposals = await read(
    supabase.rpc('list_deductions', {
      brand_id: await brandId(),
      only_decisions: ['pending'],
      sort: 'oldest',
      page_size: 100,
    }),
  )
  return proposals.map((proposal) => ({
    id: proposal.id,
    quantity: proposal.quantity,
    amount: proposal.amount,
    tailorCode: proposal.worker_code,
    tailorName: proposal.worker_name,
    cardNumber: proposal.card_number,
    inspectedOn: proposal.inspected_on,
    notes: [proposal.reasons, proposal.note].filter(Boolean).join(' · ') || null,
  }))
}

export async function showPayroll(wantedPayOn: string | null | undefined) {
  const currentPayOn = saturdayOf(today())
  const payOn = wantedPayOn ?? currentPayOn
  const isFuture = payOn > currentPayOn
  const [{ isLocked, lines }, items, slips, sampleMakers, pendingDeductions] =
    await Promise.all([
      isFuture ? { isLocked: false, lines: [] } : listLines(payOn),
      isFuture ? [] : listPayItems(payOn),
      listSlips(payOn),
      listTailors({ onlySampleMakers: true }),
      listPendingDeductions(),
    ])
  const shown = lines
    .map((line) =>
      showLine(
        line,
        items.filter((item) => item.line_id === line.line_id),
        slips.find((slip) => slip.id === line.wage_payment_id),
        sampleMakers.some((maker) => maker.id === line.worker_id),
      ),
    )
    .toSorted(byCode)

  return {
    payOn,
    startsOn: addDays(payOn, -5),
    currentPayOn,
    isFuture,
    status: isLocked ? 'locked' : 'open',
    lockedAt: isLocked
      ? (slips.map((slip) => slip.created_at).toSorted()[0] ?? null)
      : null,
    lines: shown,
    totals: {
      tailors: shown.length,
      cards: sum(shown.map((line) => line.cards.length)),
      pieces: sum(shown.map((line) => line.pieces)),
      grossWage: sum(shown.map((line) => line.grossWage)),
      transfer: sum(shown.map((line) => Math.max(line.transferAmount, 0))),
      paid: shown.filter((line) => line.status === 'paid').length,
    },
    pendingDeductions,
    sampleMakers,
  }
}
