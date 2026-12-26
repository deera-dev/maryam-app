import { z } from 'zod'
import { supabase } from '@/shared/lib/supabase'
import { type Actions, defineAction, optionalText, uuid } from './action'
import { brandId } from './brand'
import { find, read, run } from './database'
import { listEmployees, listFilters } from './employee-list'
import { confirmFirst } from './rejection'

const tailorInput = z.object({
  id: uuid.nullable(),
  code: z.string().trim().min(1).max(20),
  name: z.string().trim().min(1).max(60),
  phone: optionalText(20),
  notes: optionalText(500),
  isSampleMaker: z.boolean(),
  account: z
    .object({
      type: z.enum(['bank', 'ewallet']),
      provider: z.string().trim().min(1),
      number: z.string().trim().min(1),
      holder: z.string().trim().min(1),
    })
    .nullable(),
  confirmed: z.boolean().default(false),
})

async function listLookalikes(input: z.output<typeof tailorInput>) {
  const found = await read(
    supabase.rpc('find_similar_workers', {
      brand_id: await brandId(),
      name: input.name,
      ...(input.id ? { worker_id: input.id } : {}),
      ...(input.account ? { account_number: input.account.number } : {}),
    }),
  )
  return found.map((worker) => ({
    code: worker.resemblance === 'name' ? 'SIMILAR_TAILOR_NAME' : 'ACCOUNT_NUMBER_USED',
    name: worker.worker_name,
    tailor_code: worker.worker_code,
  }))
}

async function saveTailor(input: z.output<typeof tailorInput>) {
  confirmFirst(await listLookalikes(input), input.confirmed)
  const id = input.id ?? crypto.randomUUID()
  const kept = await find(
    supabase
      .from('workers')
      .select('does_sewing, does_finishing')
      .eq('id', id)
      .maybeSingle(),
  )
  await run(
    supabase.rpc('save_worker', {
      worker_id: id,
      brand_id: await brandId(),
      code: input.code,
      name: input.name,
      phone: input.phone ?? '',
      note: input.notes ?? '',
      does_sewing: kept?.does_sewing ?? true,
      does_finishing: kept?.does_finishing ?? false,
      makes_samples: input.isSampleMaker,
      ...(input.account
        ? {
            account_kind: input.account.type === 'bank' ? 'bank' : 'e_wallet',
            provider: input.account.provider,
            account_number: input.account.number,
            account_holder: input.account.holder,
          }
        : {}),
    }),
    { '23505': 'TAILOR_CODE_TAKEN' },
  )
  return { id }
}

export const employeeActions: Actions = {
  list: defineAction(listFilters, listEmployees),
  save_tailor: defineAction(tailorInput, saveTailor),
  set_tailor_status: defineAction(
    z.object({ id: uuid, status: z.enum(['active', 'inactive']) }),
    async ({ id, status }) => {
      await run(
        supabase.rpc('set_worker_archived', {
          worker_id: id,
          archived: status === 'inactive',
        }),
      )
      return { id }
    },
  ),
  save_cutter: defineAction(
    z.object({
      id: uuid.nullable(),
      name: z.string().trim().min(1).max(60),
      isActive: z.boolean().default(true),
    }),
    async ({ id: savedId, name, isActive }) => {
      const id = savedId ?? crypto.randomUUID()
      const brand_id = await brandId()
      const kept = await find(
        supabase
          .from('cutters')
          .select('initials, archived_at')
          .eq('id', id)
          .maybeSingle(),
      )
      const initials =
        kept?.initials ??
        (await read(supabase.rpc('suggest_initials', { brand_id, name })))
      await run(supabase.rpc('save_cutter', { cutter_id: id, brand_id, name, initials }))
      if ((kept?.archived_at == null) !== isActive) {
        await run(
          supabase.rpc('set_cutter_archived', { cutter_id: id, archived: !isActive }),
        )
      }
      return { id }
    },
  ),
}
