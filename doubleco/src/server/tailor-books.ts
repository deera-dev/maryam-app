import { z } from 'zod'
import { supabase } from '@/shared/lib/supabase'
import { brandId } from './brand'
import { byCode } from './codes'
import { read } from './database'

const weeksSchema = z.array(
  z.object({
    pays_on: z.string(),
    wage: z.number(),
    advance: z.number(),
    repayment: z.number(),
    balance: z.number(),
  }),
)

type Wanted = { tailorId?: string | null | undefined; from: string; to: string }

export async function showTailorBooks({ tailorId, from, to }: Wanted) {
  const brand_id = await brandId()
  let slipRequest = supabase
    .from('wage_payments')
    .select('worker_id, pays_on, transfer_amount')
    .eq('brand_id', brand_id)
    .is('voided_at', null)
    .gte('pays_on', from)
    .lte('pays_on', to)
  if (tailorId) slipRequest = slipRequest.eq('worker_id', tailorId)
  const [books, slips] = await Promise.all([
    read(
      supabase.rpc('list_worker_books', {
        brand_id,
        first_day: from,
        last_day: to,
        ...(tailorId ? { only_worker_id: tailorId } : {}),
      }),
    ),
    read(slipRequest),
  ])
  const transferOf = (workerId: string, payOn: string) => {
    const paid = slips.filter(
      (slip) => slip.worker_id === workerId && slip.pays_on === payOn,
    )
    if (paid.length === 0) return null
    return paid.reduce((sum, slip) => sum + slip.transfer_amount, 0)
  }

  return {
    from,
    to,
    tailors: books
      .map((book) => ({
        id: book.worker_id,
        code: book.worker_code,
        name: book.worker_name,
        account: book.account_number
          ? {
              provider: book.account_provider ?? '',
              number: book.account_number,
              holder: book.account_holder ?? '',
            }
          : null,
        openingBalance: book.opening_balance,
        weeks: weeksSchema.parse(book.weeks).map((week) => ({
          payOn: week.pays_on,
          advance: week.advance,
          wage: week.wage,
          repayment: week.repayment,
          writeOff: 0,
          transfer: transferOf(book.worker_id, week.pays_on),
          balance: week.balance,
        })),
      }))
      .toSorted(byCode),
  }
}
