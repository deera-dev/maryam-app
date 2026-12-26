import type { AppClient } from '@/lib/supabase'
import { getWorker } from './worker-requests'
import type { WorkerInput } from './worker-rules'

export async function loadWorker(
  client: AppClient,
  workerId: string | null,
): Promise<WorkerInput> {
  const worker = workerId ? await getWorker(client, workerId) : null
  const [account] = worker?.worker_payment_accounts ?? []
  const kinds = [
    worker?.does_cutting && 'cutting',
    (worker?.does_sewing ?? true) && 'sewing',
    worker?.does_finishing && 'finishing',
    worker?.makes_samples && 'samples',
  ]
  return {
    code: worker?.code ?? '',
    name: worker?.name ?? '',
    kinds: kinds.filter(Boolean).join(),
    phone: worker?.phone ?? '',
    account_kind: account?.kind ?? '',
    provider: account?.provider ?? '',
    account_number: account?.account_number ?? '',
    account_holder: account?.account_holder ?? '',
    note: worker?.note ?? '',
  }
}
