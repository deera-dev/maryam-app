import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import type { NameList } from './name-lists'

type Choice = { id: string; name: string; archived_at: string | null }
export type ChoiceTable = NameList | 'suppliers' | 'cash_accounts' | 'cutters' | 'fabrics'

const cacheKeys: Partial<Record<ChoiceTable, string>> = {
  suppliers: 'suppliers',
  cash_accounts: 'cash_accounts',
  cutters: 'cutters',
  fabrics: 'fabrics',
}

export function useChoices(table: ChoiceTable) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery({
    queryKey: [cacheKeys[table] ?? 'names', 'choices', table, brand.id],
    queryFn: async () => {
      const { data, error } = await client
        .from(table)
        .select('id, name, archived_at')
        .eq('brand_id', brand.id)
        .order('name')
      if (error) throw error
      return data as Choice[]
    },
  })
}

export function nameOf(choices: Choice[] | undefined, id: string) {
  return choices?.find((choice) => choice.id === id)?.name ?? ''
}

export function inUse(choices: Choice[] | undefined, current = '') {
  return (choices ?? [])
    .filter(({ id, archived_at }) => archived_at === null || id === current)
    .map(({ id, name }) => ({ value: id, label: name }))
}
