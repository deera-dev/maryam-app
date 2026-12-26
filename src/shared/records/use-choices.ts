import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query'
import { type AppClient, useClient } from '@/lib/supabase'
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

export function choicesQuery(client: AppClient, brandId: string, table: ChoiceTable) {
  return queryOptions({
    queryKey: [cacheKeys[table] ?? 'names', 'choices', table, brandId],
    queryFn: async () => {
      const { data, error } = await client
        .from(table)
        .select('id, name, archived_at')
        .eq('brand_id', brandId)
        .order('name')
      if (error) throw error
      return data as Choice[]
    },
  })
}

export function useChoices(table: ChoiceTable) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery(choicesQuery(client, brand.id, table))
}

export function useChoiceLoader() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()

  return async function loadChoices(table: ChoiceTable) {
    const choices = await queryClient
      .ensureQueryData(choicesQuery(client, brand.id, table))
      .catch(() => [])
    return inUse(choices)
  }
}

export function useOnlyChoice() {
  const loadChoices = useChoiceLoader()

  return async function findOnlyChoice(table: ChoiceTable) {
    const [only, ...others] = await loadChoices(table)
    return only && others.length === 0 ? only.value : ''
  }
}

export function nameOf(choices: Choice[] | undefined, id: string) {
  return choices?.find((choice) => choice.id === id)?.name ?? ''
}

export function inUse(choices: Choice[] | undefined, current = '') {
  return (choices ?? [])
    .filter(({ id, archived_at }) => archived_at === null || id === current)
    .map(({ id, name }) => ({ value: id, label: name }))
}
