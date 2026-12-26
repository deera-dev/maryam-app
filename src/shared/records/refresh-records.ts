import type { QueryClient } from '@tanstack/react-query'

const recordKeys = [
  'locations',
  'sizes',
  'stores',
  'suppliers',
  'cash_accounts',
  'cash',
  'cash_categories',
  'names',
  'colors',
  'fabric_types',
  'supply_types',
  'fabrics',
  'supplies',
  'cutters',
  'work_orders',
  'workers',
  'sewing_workshops',
  'wage_rates',
  'sewing_cards',
  'finishing',
  'finishing_tasks',
  'finishing_rates',
  'payroll',
  'salaries',
  'cash_advances',
  'pay_adjustments',
  'reject_reasons',
  'product_models',
  'products',
  'product_costs',
  'purchases',
  'sales_orders',
  'resellers',
  'customers',
  'stock',
  'sales',
  'problem_reports',
  'history',
  'waiting-work',
]

export function refreshRecords(queryClient: QueryClient) {
  return Promise.all(
    recordKeys.map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
  )
}
