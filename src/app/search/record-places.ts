import type { IconName } from '@/shared/icons/shapes'
import type { PageLink } from '@/shared/records/role-only'
import type { SearchKind } from './search-requests'

type RecordPlace = { icon: IconName; link: (id: string) => PageLink }

const nameLink = (list: string) => (nameId: string) => ({
  to: '/settings/names/$list/$nameId' as const,
  params: { list, nameId },
})
const purchaseLink = (purchaseId: string) => ({
  to: '/purchases/$purchaseId' as const,
  params: { purchaseId },
})

export const recordPlaces: Record<SearchKind, RecordPlace> = {
  product: {
    icon: 'gown',
    link: (modelId) => ({ to: '/products/$modelId', params: { modelId } }),
  },
  work_order: {
    icon: 'clipboard',
    link: (orderId) => ({ to: '/cutting/orders/$orderId', params: { orderId } }),
  },
  model_to_sew: {
    icon: 'needle',
    link: (modelId) => ({ to: '/sewing/$modelId', params: { modelId } }),
  },
  sewing_card: {
    icon: 'clipboard',
    link: (cardId) => ({ to: '/sewing-cards/$cardId', params: { cardId } }),
  },
  worker: {
    icon: 'people',
    link: (workerId) => ({ to: '/workers/$workerId', params: { workerId } }),
  },
  cash_advance: {
    icon: 'wallet',
    link: (workerId) => ({ to: '/cash-advances/$workerId', params: { workerId } }),
  },
  wage_payment: {
    icon: 'coins',
    link: (slipId) => ({ to: '/payroll/slips/$slipId', params: { slipId } }),
  },
  staff_salary: {
    icon: 'coins',
    link: (staffId) => ({ to: '/salaries/staff/$staffId', params: { staffId } }),
  },
  salary_payment: {
    icon: 'receipt',
    link: (slipId) => ({ to: '/salaries/slips/$slipId', params: { slipId } }),
  },
  sale: {
    icon: 'receipt',
    link: (saleId) => ({ to: '/sales/$saleId', params: { saleId } }),
  },
  sales_return: {
    icon: 'box',
    link: (returnId) => ({ to: '/sales/returns/$returnId', params: { returnId } }),
  },
  cash_closing: {
    icon: 'wallet',
    link: (closingId) => ({ to: '/cash-closings/$closingId', params: { closingId } }),
  },
  cash_entry: {
    icon: 'moneyOut',
    link: (entryId) => ({ to: '/finance/entries/$entryId', params: { entryId } }),
  },
  payable_payment: {
    icon: 'receipt',
    link: (paymentId) => ({
      to: '/finance/debts/payments/$paymentId',
      params: { paymentId },
    }),
  },
  cash_category: {
    icon: 'label',
    link: (categoryId) => ({
      to: '/finance/categories/$categoryId',
      params: { categoryId },
    }),
  },
  fabric: {
    icon: 'foldedFabric',
    link: (fabricId) => ({ to: '/fabrics/$fabricId', params: { fabricId } }),
  },
  fabric_purchase: { icon: 'crate', link: purchaseLink },
  supply: {
    icon: 'spool',
    link: (supplyId) => ({ to: '/supplies/$supplyId', params: { supplyId } }),
  },
  supply_purchase: { icon: 'receipt', link: purchaseLink },
  fabric_opening: { icon: 'warehouse', link: purchaseLink },
  supply_opening: { icon: 'warehouse', link: purchaseLink },
  opening_payable: {
    icon: 'receipt',
    link: (debtId) => ({ to: '/finance/debts/$debtId', params: { debtId } }),
  },
  supplier: {
    icon: 'shop',
    link: (supplierId) => ({ to: '/suppliers/$supplierId', params: { supplierId } }),
  },
  sales_order: {
    icon: 'basket',
    link: (orderId) => ({ to: '/orders/$orderId', params: { orderId } }),
  },
  order_return: {
    icon: 'box',
    link: (returnId) => ({ to: '/orders/returns/$returnId', params: { returnId } }),
  },
  reseller: {
    icon: 'people',
    link: (resellerId) => ({ to: '/resellers/$resellerId', params: { resellerId } }),
  },
  customer: {
    icon: 'people',
    link: (customerId) => ({ to: '/customers/$customerId', params: { customerId } }),
  },
  delivery_note: {
    icon: 'box',
    link: (deliveryId) => ({ to: '/deliveries/$deliveryId', params: { deliveryId } }),
  },
  finishing_batch: {
    icon: 'crate',
    link: (batchId) => ({ to: '/finishing/batches/$batchId', params: { batchId } }),
  },
  stock_count: {
    icon: 'clipboard',
    link: (countId) => ({ to: '/stock/counts/$countId', params: { countId } }),
  },
  stock_opening: {
    icon: 'warehouse',
    link: (openingId) => ({ to: '/stock/openings/$openingId', params: { openingId } }),
  },
  staff: {
    icon: 'people',
    link: (staffId) => ({ to: '/staff/$staffId', params: { staffId } }),
  },
  sewing_workshop: {
    icon: 'sewingMachine',
    link: (workshopId) => ({
      to: '/settings/workshops/$workshopId',
      params: { workshopId },
    }),
  },
  cutter: {
    icon: 'scissors',
    link: (cutterId) => ({ to: '/settings/cutters/$cutterId', params: { cutterId } }),
  },
  location: {
    icon: 'warehouse',
    link: (locationId) => ({
      to: '/settings/locations/$locationId',
      params: { locationId },
    }),
  },
  problem_report: {
    icon: 'clipboard',
    link: (reportId) => ({ to: '/problem-reports/$reportId', params: { reportId } }),
  },
  size: {
    icon: 'measuringTape',
    link: (sizeId) => ({ to: '/settings/sizes/$sizeId', params: { sizeId } }),
  },
  cash_account: {
    icon: 'wallet',
    link: (cashAccountId) => ({
      to: '/settings/cash-accounts/$cashAccountId',
      params: { cashAccountId },
    }),
  },
  reject_reason: {
    icon: 'priceTag',
    link: (reasonId) => ({
      to: '/settings/reject-reasons/$reasonId',
      params: { reasonId },
    }),
  },
  finishing_task: {
    icon: 'iron',
    link: (taskId) => ({
      to: '/settings/finishing-tasks/$taskId',
      params: { taskId },
    }),
  },
  fabric_type: { icon: 'label', link: nameLink('fabric_types') },
  color: { icon: 'label', link: nameLink('colors') },
  supply_type: { icon: 'label', link: nameLink('supply_types') },
}
