import type { AppClient } from '@/lib/supabase'
import {
  activeOrArchived,
  type FileRows,
  fileRows,
  keepDigits,
  loadEveryRow,
} from '@/shared/list/list-file'
import { messages } from '@/shared/messages'
import type { WorkerRow } from './worker-requests'
import { describeKinds } from './worker-table'

const texts = messages.worker

async function loadAccounts(client: AppClient, brandId: string) {
  const { data, error } = await client
    .from('worker_payment_accounts')
    .select('worker_id, provider, account_number, account_holder')
    .eq('brand_id', brandId)
    .is('replaced_at', null)
  if (error) throw error
  return new Map(data.map((account) => [account.worker_id, account]))
}

async function loadBalances(client: AppClient, brandId: string) {
  const rows = await loadEveryRow(
    async ({ after_id, page_size }) => {
      const { data, error } = await client.rpc('list_cash_advances', {
        brand_id: brandId,
        page_size,
        ...(after_id ? { after_id } : {}),
      })
      if (error) throw error
      return data.map((row) => ({ ...row, id: row.worker_id }))
    },
    { search: '', sort: 'name', chosen: {} },
  )
  return new Map(rows.map(({ id, balance }) => [id, balance]))
}

export async function workerFileRows(
  client: AppClient,
  brandId: string,
  workers: WorkerRow[],
): Promise<FileRows> {
  const [accounts, balances] = await Promise.all([
    loadAccounts(client, brandId),
    loadBalances(client, brandId),
  ])
  return fileRows(
    [
      [texts.code, ({ code }) => code],
      [texts.name, ({ name }) => name],
      [texts.kind, describeKinds],
      [messages.settings.statusLabel, activeOrArchived],
      [texts.phone, ({ phone }) => keepDigits(phone)],
      [texts.provider, ({ id }) => accounts.get(id)?.provider ?? null],
      [texts.accountNumber, ({ id }) => keepDigits(accounts.get(id)?.account_number)],
      [texts.accountHolder, ({ id }) => accounts.get(id)?.account_holder ?? null],
      [messages.cashAdvance.leftInTable, ({ id }) => balances.get(id) ?? 0],
    ],
    workers,
  )
}
