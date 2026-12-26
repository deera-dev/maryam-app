import { z } from 'zod'
import { supabase } from '@/shared/lib/supabase'
import { listBalances } from './advance-balances'
import { brandId } from './brand'
import { read } from './database'

async function listTailorsWithAccounts() {
  const [workers, accounts, balances] = await Promise.all([
    read(
      supabase
        .from('workers')
        .select('id, code, name, phone, note, makes_samples, archived_at')
        .eq('brand_id', await brandId())
        .or('does_sewing.eq.true,makes_samples.eq.true'),
    ),
    read(
      supabase
        .from('worker_payment_accounts')
        .select('worker_id, kind, provider, account_number, account_holder')
        .eq('brand_id', await brandId())
        .is('replaced_at', null),
    ),
    listBalances(),
  ])
  return workers.map((worker) => {
    const account = accounts.find(({ worker_id }) => worker_id === worker.id)
    return {
      id: worker.id,
      type: 'tailor' as const,
      code: worker.code as string | null,
      name: worker.name,
      phone: worker.phone,
      notes: worker.note,
      isSampleMaker: worker.makes_samples,
      status: worker.archived_at === null ? ('active' as const) : ('inactive' as const),
      account: account
        ? {
            type: account.kind === 'bank' ? 'bank' : 'ewallet',
            provider: account.provider,
            number: account.account_number,
            holder: account.account_holder,
          }
        : null,
      advanceBalance:
        balances.find(({ tailorId }) => tailorId === worker.id)?.balance ?? 0,
    }
  })
}

async function listCutters() {
  const cutters = await read(
    supabase
      .from('cutters')
      .select('id, name, archived_at')
      .eq('brand_id', await brandId()),
  )
  return cutters.map((cutter) => ({
    id: cutter.id,
    type: 'cutter' as const,
    code: null,
    name: cutter.name,
    phone: null,
    notes: null,
    isSampleMaker: false,
    status: cutter.archived_at === null ? ('active' as const) : ('inactive' as const),
    account: null,
    advanceBalance: 0,
  }))
}

export const listFilters = z.object({
  status: z.enum(['active', 'inactive', 'all']).default('active'),
  type: z.enum(['tailor', 'cutter', 'sample', 'all']).default('all'),
  search: z.string().trim().max(60).default(''),
})

export async function listEmployees({
  status,
  type,
  search,
}: z.output<typeof listFilters>) {
  const [tailors, cutters] = await Promise.all([listTailorsWithAccounts(), listCutters()])
  const ofType = [...tailors, ...cutters].filter(
    (employee) =>
      type === 'all' ||
      (type === 'sample' ? employee.isSampleMaker : employee.type === type),
  )
  const count = (wanted: string) => ofType.filter((one) => one.status === wanted).length
  const needle = search.toLowerCase()
  const codeOf = (employee: { code: string | null }) => employee.code ?? ''
  return {
    summary: {
      active: count('active'),
      inactive: count('inactive'),
      all: ofType.length,
    },
    employees: ofType
      .filter((employee) => status === 'all' || employee.status === status)
      .filter(
        (employee) =>
          employee.name.toLowerCase().includes(needle) ||
          codeOf(employee).toLowerCase() === needle,
      )
      .toSorted(
        (a, b) =>
          b.type.localeCompare(a.type) ||
          codeOf(a).localeCompare(codeOf(b), 'id', { numeric: true }) ||
          a.name.localeCompare(b.name),
      ),
  }
}
