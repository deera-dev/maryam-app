import { z } from 'zod'
import { supabase } from '@/shared/lib/supabase'
import { brandId } from './brand'
import { byCode } from './codes'
import { read } from './database'

const balancesSchema = z.array(
  z.object({
    worker_id: z.string(),
    code: z.string(),
    name: z.string(),
    is_archived: z.boolean(),
    borrowed: z.number(),
    repaid: z.number(),
    written_off: z.number(),
    balance: z.number(),
  }),
)

export async function listBalances() {
  const balances = await read(
    supabase.rpc('list_doubleco_advances', { brand_id: await brandId() }),
  )
  return balancesSchema
    .parse(balances)
    .map((row) => ({
      tailorId: row.worker_id,
      code: row.code,
      name: row.name,
      status: row.is_archived ? 'inactive' : 'active',
      borrowed: row.borrowed,
      repaid: row.repaid,
      writtenOff: row.written_off,
      balance: row.balance,
    }))
    .toSorted(byCode)
}
