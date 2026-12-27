import type { LinkProps } from '@tanstack/react-router'
import type { FormName } from '@/shared/drafts/draft-server'
import type { NameList } from '@/shared/records/name-lists'

export type DraftLink = Pick<LinkProps, 'to' | 'params' | 'search'>

function nameLink(list: NameList, id: string, nameId: string | null): DraftLink {
  return nameId
    ? { to: '/settings/names/$list/$nameId', params: { list, nameId } }
    : { to: '/settings/names/$list/new', params: { list }, search: { draft: id } }
}

const pricesLink = (purchaseId: string | null): DraftLink => ({
  to: '/purchases/$purchaseId/prices',
  params: { purchaseId: purchaseId ?? '' },
})

export const draftLinks: Record<
  FormName,
  (id: string, recordId: string | null) => DraftLink
> = {
  brand_settings: () => ({ to: '/settings/brand' }),
  daily_summary: () => ({ to: '/settings/daily-summary' }),
  problem_report: (id) => ({ to: '/problem-reports/new', search: { draft: id } }),
  profile: () => ({ to: '/account/profile' }),
  location: (id, locationId) =>
    locationId
      ? { to: '/settings/locations/$locationId', params: { locationId } }
      : { to: '/settings/locations/new', search: { draft: id } },
  size: (id, sizeId) =>
    sizeId
      ? { to: '/settings/sizes/$sizeId', params: { sizeId } }
      : { to: '/settings/sizes/new', search: { draft: id } },
  supplier: (id, supplierId) =>
    supplierId
      ? { to: '/suppliers/$supplierId', params: { supplierId } }
      : { to: '/suppliers/new', search: { draft: id } },
  fabric_type: (id, nameId) => nameLink('fabric_types', id, nameId),
  color: (id, nameId) => nameLink('colors', id, nameId),
  supply_type: (id, nameId) => nameLink('supply_types', id, nameId),
  fabric: (id, fabricId) =>
    fabricId
      ? { to: '/fabrics/$fabricId', params: { fabricId } }
      : { to: '/fabrics/new', search: { draft: id } },
  fabric_purchase: (id) => ({ to: '/fabrics/receive', search: { draft: id } }),
  supply: (id, supplyId) =>
    supplyId
      ? { to: '/supplies/$supplyId', params: { supplyId } }
      : { to: '/supplies/new', search: { draft: id } },
  supply_purchase: (id) => ({ to: '/supplies/buy', search: { draft: id } }),
  supply_usage: (id) => ({ to: '/supplies/use', search: { draft: id } }),
  past_model: (id) => ({ to: '/stock/past-models/new', search: { draft: id } }),
  opening_stock: (id) => ({ to: '/stock/openings/new', search: { draft: id } }),
  stock_count: (id) => ({ to: '/stock/counts/new', search: { draft: id } }),
  counted_model: (id) => ({ to: '/stock/counts/models/new', search: { draft: id } }),
  finish_stock_count: (_, countId) => ({
    to: '/stock/counts/$countId/finish',
    params: { countId: countId ?? '' },
  }),
  delivery_note: (id, batchId) => ({
    to: '/deliveries/new',
    search: batchId ? { batch: batchId } : { draft: id },
  }),
  sales_order: (id, orderId) =>
    orderId
      ? { to: '/orders/$orderId/edit', params: { orderId } }
      : { to: '/orders/new', search: { draft: id } },
  reseller: (id, resellerId) =>
    resellerId
      ? { to: '/resellers/$resellerId', params: { resellerId } }
      : { to: '/resellers/new', search: { draft: id } },
  customer: (id, customerId) =>
    customerId
      ? { to: '/customers/$customerId', params: { customerId } }
      : { to: '/customers/new', search: { draft: id } },
  receive_delivery: (_, deliveryId) => ({
    to: '/deliveries/$deliveryId/receive',
    params: { deliveryId: deliveryId ?? '' },
  }),
  finishing_task: (id, taskId) =>
    taskId
      ? { to: '/settings/finishing-tasks/$taskId', params: { taskId } }
      : { to: '/settings/finishing-tasks/new', search: { draft: id } },
  cutting_rates: () => ({ to: '/settings/cutting-rates' }),
  cutting_spreads: (id) => ({ to: '/cutting/spreads', search: { draft: id } }),
  finishing_rates: () => ({ to: '/settings/finishing-rates' }),
  finishing_model_rates: () => ({ to: '/settings/finishing-rates' }),
  finishing_work: (id) => ({ to: '/finishing/work/new', search: { draft: id } }),
  finishing_defects: (id) => ({ to: '/finishing/defects/new', search: { draft: id } }),
  finishing_batch: (id) => ({ to: '/finishing/batches/new', search: { draft: id } }),
  receive_finishing: (_, batchId) => ({
    to: '/finishing/batches/$batchId/receive',
    params: { batchId: batchId ?? '' },
  }),
  cutting: (id) => ({ to: '/cutting', search: { draft: id } }),
  work_order: (id, orderId) =>
    orderId
      ? { to: '/cutting/orders/$orderId/edit', params: { orderId } }
      : { to: '/cutting/orders/new', search: { draft: id } },
  ordered_cutting: (_, orderId) => ({
    to: '/cutting/orders/$orderId/cut',
    params: { orderId: orderId ?? '' },
  }),
  cutting_correction: (_, modelId) => ({
    to: '/products/$modelId/correct',
    params: { modelId: modelId ?? '' },
  }),
  cutter: (id, cutterId) =>
    cutterId
      ? { to: '/settings/cutters/$cutterId', params: { cutterId } }
      : { to: '/settings/cutters/new', search: { draft: id } },
  worker: (id, workerId) =>
    workerId
      ? { to: '/workers/$workerId', params: { workerId } }
      : { to: '/workers/new', search: { draft: id } },
  sewing_workshop: (id, workshopId) =>
    workshopId
      ? { to: '/settings/workshops/$workshopId', params: { workshopId } }
      : { to: '/settings/workshops/new', search: { draft: id } },
  wage_rates: () => ({ to: '/settings/wage-rates' }),
  fixed_costs: () => ({ to: '/settings/fixed-costs' }),
  workshop_rates: (_, workshopId) => ({
    to: '/settings/workshops/$workshopId',
    params: { workshopId: workshopId ?? '' },
  }),
  cash_advance: (id) => ({ to: '/cash-advances/new', search: { draft: id } }),
  pay_adjustment: (id) => ({ to: '/pay-adjustments/new', search: { draft: id } }),
  salary_components: (_, staffId) => ({
    to: '/salaries/staff/$staffId/parts',
    params: { staffId: staffId ?? '' },
  }),
  salary_adjustment: (id) => ({
    to: '/salary-adjustments/new',
    search: { draft: id },
  }),
  staff_cash_advance: (id) => ({ to: '/staff-advances/new', search: { draft: id } }),
  sewing_cards: (_, modelId) => ({
    to: '/sewing/$modelId/new',
    params: { modelId: modelId ?? '' },
  }),
  sewing_hand_in: (id) => ({ to: '/sewing/scan', search: { draft: id } }),
  many_sewing_cards: (id) => ({ to: '/sewing/cards/new', search: { draft: id } }),
  model_wage: (_, modelId) => ({
    to: '/sewing/$modelId',
    params: { modelId: modelId ?? '' },
  }),
  product_minimums: (_, modelId) => ({
    to: '/products/$modelId/minimums',
    params: { modelId: modelId ?? '' },
  }),
  product_prices: (_, modelId) => ({
    to: '/products/$modelId/prices',
    params: { modelId: modelId ?? '' },
  }),
  product_costs: (_, modelId) => ({
    to: '/products/$modelId/costs',
    params: { modelId: modelId ?? '' },
  }),
  sale: (id) => ({ to: '/sales/new', search: { draft: id } }),
  order_return: (_, orderId) => ({
    to: '/orders/$orderId/return',
    params: { orderId: orderId ?? '' },
  }),
  sales_return: (_, saleId) => ({
    to: '/sales/$saleId/return',
    params: { saleId: saleId ?? '' },
  }),
  cash_closing: (id) => ({ to: '/cash-closings/new', search: { draft: id } }),
  store_accounts: (_, locationId) => ({
    to: '/settings/locations/$locationId',
    params: { locationId: locationId ?? '' },
  }),
  price_list: (id) => ({ to: '/products/prices', search: { draft: id } }),
  cut_fabrics: (id) => ({ to: '/fabrics/cuts', search: { draft: id } }),
  reject_reason: (id, reasonId) =>
    reasonId
      ? { to: '/settings/reject-reasons/$reasonId', params: { reasonId } }
      : { to: '/settings/reject-reasons/new', search: { draft: id } },
  cash_account: (id, cashAccountId) =>
    cashAccountId
      ? { to: '/settings/cash-accounts/$cashAccountId', params: { cashAccountId } }
      : { to: '/settings/cash-accounts/new', search: { draft: id } },
  cash_entry: (id) => ({ to: '/finance/entries/new', search: { draft: id } }),
  cash_transfer: (id) => ({ to: '/finance/transfers/new', search: { draft: id } }),
  opening_balances: (id) => ({ to: '/finance/opening', search: { draft: id } }),
  opening_payables: (id) => ({ to: '/finance/debts/opening', search: { draft: id } }),
  fabric_opening: (id) => ({ to: '/fabrics/openings/new', search: { draft: id } }),
  supply_opening: (id) => ({ to: '/supplies/openings/new', search: { draft: id } }),
  fabric_opening_prices: (_, purchaseId) => pricesLink(purchaseId),
  supply_opening_prices: (_, purchaseId) => pricesLink(purchaseId),
  purchase_correction: (_, purchaseId) => ({
    to: '/purchases/$purchaseId/correct',
    params: { purchaseId: purchaseId ?? '' },
  }),
  payable_payment: (id) => ({ to: '/finance/debts/pay', search: { draft: id } }),
  cash_category: (id, categoryId) =>
    categoryId
      ? { to: '/finance/categories/$categoryId', params: { categoryId } }
      : { to: '/finance/categories/new', search: { draft: id } },
}
