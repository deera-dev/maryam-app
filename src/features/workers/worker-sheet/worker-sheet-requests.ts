import { z } from 'zod'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { EnteredWorker } from './sheet-rows'

const knownWorkers = z.array(
  z.object({
    id: z.string(),
    code: z.string(),
    name: z.string(),
    cutting: z.boolean(),
    sewing: z.boolean(),
    finishing: z.boolean(),
    samples: z.boolean(),
    provider: z.string().nullable(),
    account_number: z.string().nullable(),
    has_old_advance: z.boolean(),
  }),
)

export type KnownWorker = z.infer<typeof knownWorkers>[number]

export async function getWorkerSheet(client: AppClient, brandId: string) {
  const { data, error } = await client.rpc('get_worker_sheet', { brand_id: brandId })
  if (error) throw error
  return knownWorkers.parse(data)
}

export async function saveWorkerSheet(
  client: AppClient,
  brandId: string,
  workers: EnteredWorker[],
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_worker_sheet', {
    brand_id: brandId,
    workers: workers.map((worker) => ({
      ...worker,
      worker_id: worker.worker_id ?? crypto.randomUUID(),
    })),
    ...draft,
  })
  if (error) throw error
}
