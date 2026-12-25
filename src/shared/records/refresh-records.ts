import type { QueryClient } from '@tanstack/react-query'

const recordKeys = [
  'locations',
  'sizes',
  'stores',
  'suppliers',
  'cash_accounts',
  'names',
  'fabrics',
  'supplies',
  'cutters',
  'workers',
  'sewing_workshops',
  'wage_rates',
  'sewing_cards',
  'reject_reasons',
  'product_models',
  'purchases',
  'stock',
  'history',
]

export function refreshRecords(queryClient: QueryClient) {
  return Promise.all(
    recordKeys.map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
  )
}
