import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { useChoices } from '@/shared/records/use-choices'
import { useCategories } from './category-requests'

const texts = messages.cash

function everyOption(rows: { id: string; name: string }[] | undefined) {
  return (rows ?? []).map(({ id, name }) => ({ value: id, label: name }))
}

export function useAccountOptions() {
  return everyOption(useChoices('cash_accounts').data)
}

export const dateFilter = {
  id: 'dates' as const,
  label: texts.day,
  options: [],
  isDates: true,
}

export function useCashFilters() {
  const accounts = useAccountOptions()
  const categories = useCategories()
  return {
    dates: dateFilter,
    accounts: { id: 'accounts' as const, label: texts.account, options: accounts },
    kinds: { id: 'kinds' as const, label: texts.kind, options: toOptions(texts.kinds) },
    categories: {
      id: 'categories' as const,
      label: texts.category,
      options: everyOption(categories.data),
    },
  }
}
