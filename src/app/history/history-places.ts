import type { RowPage } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { recordPlaces } from '../search/record-places'
import type { SearchKind } from '../search/search-requests'
import type { SavedEntry } from './history-requests'

type Names = Record<string, string>
type RecordKey = 'record_id' | 'parent_id' | 'salary_staff_id' | 'salary_payment_id'
type Place = {
  kind?: SearchKind
  title?: string
  key?: RecordKey
  page?: RowPage
  isForPerson?: boolean
  isSearched?: boolean
}

const ofParent = (kind: SearchKind): Place => ({ kind, key: 'parent_id' })
const kinds = messages.search.kinds
const brandPlace: Place = {
  title: messages.brandSettings.title,
  page: { to: '/settings/brand' },
}
const fixedCostPlace: Place = {
  title: messages.fixedCost.title,
  page: { to: '/settings/fixed-costs' },
}
const openingPlace: Place = {
  kind: 'supply_opening',
  title: messages.purchase.sources.opening,
}
const oldDebtPlace: Place = { kind: 'opening_payable' }
const salaryPlace: Place = { kind: 'staff_salary', key: 'salary_staff_id' }

const places: Record<string, Place> = {
  product_models: { kind: 'product' },
  product_prices: ofParent('product'),
  product_minimums: ofParent('product'),
  product_model_costs: ofParent('product'),
  product_model_wages: ofParent('product'),
  cutting_results: ofParent('product'),
  cutting_wages: ofParent('product'),
  cutting_wage_payments: ofParent('product'),
  wage_corrections: ofParent('product'),
  cutting_rates: {
    title: messages.cuttingRate.title,
    page: { to: '/settings/cutting-rates' },
  },
  fabric_usages: ofParent('product'),
  supply_usages: ofParent('product'),
  finishing_work_logs: ofParent('product'),
  fiscal_periods: { title: messages.historyList.period },
  stock_counts: { kind: 'stock_count' },
  stock_count_items: ofParent('stock_count'),
  stock_openings: { kind: 'stock_opening' },
  stock_movements: {
    title: messages.stock.short,
    page: { to: '/stock/movements' },
  },
  fabrics: { kind: 'fabric' },
  fabric_colorways: ofParent('fabric'),
  fabric_types: { kind: 'fabric_type' },
  colors: { kind: 'color' },
  supplies: { kind: 'supply' },
  supply_types: { kind: 'supply_type' },
  purchases: { kind: 'supply_purchase', title: messages.historyList.purchase },
  fabric_lots: ofParent('fabric_purchase'),
  supply_lots: ofParent('supply_purchase'),
  suppliers: { kind: 'supplier' },
  cutters: { kind: 'cutter' },
  work_orders: { kind: 'work_order' },
  work_order_wages: ofParent('work_order'),
  work_order_sizes: ofParent('work_order'),
  work_order_combinations: ofParent('work_order'),
  sewing_cards: { kind: 'sewing_card' },
  sewing_card_items: ofParent('sewing_card'),
  inspections: ofParent('sewing_card'),
  inspection_items: { title: messages.inspection.title },
  sewing_workshops: { kind: 'sewing_workshop' },
  wage_rates: {
    title: messages.wageRate.title,
    key: 'parent_id',
    page: { to: '/settings/wage-rates' },
  },
  fixed_cost_sheets: fixedCostPlace,
  fixed_costs: { ...fixedCostPlace, key: 'parent_id' },
  reject_reasons: { kind: 'reject_reason' },
  finishing_tasks: { kind: 'finishing_task' },
  finishing_rates: ofParent('finishing_task'),
  finishing_defects: {
    title: messages.finishingDefect.title,
    key: 'parent_id',
    page: { to: '/finishing/defects' },
  },
  finishing_batches: { kind: 'finishing_batch' },
  finishing_batch_items: ofParent('finishing_batch'),
  workers: { kind: 'worker' },
  worker_payment_accounts: ofParent('worker'),
  wage_payments: { kind: 'wage_payment', isForPerson: true },
  cash_advance_movements: ofParent('cash_advance'),
  pay_adjustments: {
    title: messages.payAdjustment.title,
    key: 'parent_id',
    page: { to: '/pay-adjustments' },
    isSearched: true,
  },
  planned_repayments: ofParent('cash_advance'),
  deduction_proposals: {
    title: messages.deduction.title,
    key: 'parent_id',
    page: { to: '/deductions' },
  },
  sales: { kind: 'sale' },
  sale_items: ofParent('sale'),
  sales_returns: { kind: 'sales_return' },
  sales_return_items: ofParent('sales_return'),
  cash_closings: { kind: 'cash_closing' },
  delivery_notes: { kind: 'delivery_note' },
  delivery_note_items: ofParent('delivery_note'),
  sales_orders: { kind: 'sales_order' },
  sales_order_items: ofParent('sales_order'),
  sales_order_payments: ofParent('sales_order'),
  order_returns: { kind: 'order_return' },
  order_return_items: ofParent('order_return'),
  customers: { kind: 'customer' },
  resellers: { kind: 'reseller' },
  cash_entries: { kind: 'cash_entry' },
  cash_categories: { kind: 'cash_category' },
  payable_payments: { kind: 'payable_payment' },
  payable_payment_items: ofParent('payable_payment'),
  payables: { title: messages.debt.title, page: { to: '/finance/debts' } },
  cash_movements: { title: messages.cash.title, page: { to: '/finance' } },
  cash_accounts: { kind: 'cash_account' },
  staff: { kind: 'staff' },
  company_owners: ofParent('staff'),
  company_developers: ofParent('staff'),
  staff_brand_roles: ofParent('staff'),
  staff_permissions: ofParent('staff'),
  staff_locations: ofParent('staff'),
  password_requests: ofParent('staff'),
  staff_salaries: salaryPlace,
  salary_components: salaryPlace,
  salary_adjustments: salaryPlace,
  salary_payments: { kind: 'salary_payment', isForPerson: true },
  salary_payment_lines: { kind: 'salary_payment', key: 'salary_payment_id' },
  companies: { title: messages.historyList.company },
  brands: brandPlace,
  brand_settings: brandPlace,
  document_prefixes: brandPlace,
  locations: { kind: 'location' },
  store_accounts: ofParent('location'),
  sizes: { kind: 'size' },
  print_offsets: { title: messages.printing.title, page: { to: '/settings/printing' } },
  problem_reports: { kind: 'problem_report' },
}

export type FoundPlace = { title: string; name: string; page: RowPage | null }

export function placeOf(entry: SavedEntry, names: Names): FoundPlace {
  const place = placeFor(entry)
  const id = idOf(entry, place.key ?? 'record_id')
  const named =
    place.key === 'salary_staff_id' ? (entry.parent_id ?? entry.record_id) : id
  const person = place.isForPerson && names[entry.parent_id ?? '']
  const name = joinWith(', ', [names[named ?? ''] ?? entry.document_number, person])
  const isGone = entry.action === 'delete' && !place.key
  const link = place.kind && id ? recordPlaces[place.kind].link(id) : null
  const page = place.page ?? link
  return {
    title: place.title ?? (place.kind ? kinds[place.kind].title : ''),
    name,
    page:
      isGone || !page
        ? null
        : { ...page, ...(place.isSearched ? { search: { q: name } } : {}) },
  }
}

function idOf(entry: SavedEntry, key: RecordKey) {
  if (key !== 'salary_payment_id') return entry[key]
  const id = (entry.after_data ?? entry.before_data)?.[key]
  return typeof id === 'string' ? id : null
}

function joinWith(mark: string, words: (string | null | false | undefined)[]) {
  return words.filter(Boolean).join(mark)
}

function placeFor(entry: SavedEntry): Place {
  const place = places[entry.source_table] ?? { title: messages.historyList.otherData }
  const { payment, source_type } = { ...entry.first_data, ...entry.after_data }
  if (entry.source_table === 'purchases' && payment === 'opening') return openingPlace
  if (entry.source_table === 'payables' && source_type === null) return oldDebtPlace
  return entry.salary_staff_id && entry.source_table === 'cash_advance_movements'
    ? salaryPlace
    : place
}
