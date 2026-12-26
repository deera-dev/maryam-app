import { holdsRole, type StaffBrand } from '@/shared/current-staff'
import type { RowPage } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { StockMovement } from './movement-queries'
import { orderReaders } from './stock-roles'

const texts = messages.stockMovement

export function sourcePage(
  { source_type, source_id }: StockMovement,
  brand: StaffBrand,
): RowPage | null {
  if (source_type === 'opening_stock') {
    return { to: '/stock/openings/$openingId', params: { openingId: source_id } }
  }
  if (source_type === 'stock_count') {
    return { to: '/stock/counts/$countId', params: { countId: source_id } }
  }
  if (source_type === 'delivery_note') {
    return { to: '/deliveries/$deliveryId', params: { deliveryId: source_id } }
  }
  if (source_type === 'sales_order' && holdsRole(brand, orderReaders)) {
    return { to: '/orders/$orderId', params: { orderId: source_id } }
  }
  if (source_type === 'order_return' && holdsRole(brand, orderReaders)) {
    return { to: '/orders/returns/$returnId', params: { returnId: source_id } }
  }
  if (source_type === 'sale') {
    return { to: '/sales/$saleId', params: { saleId: source_id } }
  }
  if (source_type === 'sales_return') {
    return { to: '/sales/returns/$returnId', params: { returnId: source_id } }
  }
  return null
}

export function describeSource({ source_type, is_reversal }: StockMovement) {
  const source = texts.sources[source_type]
  return is_reversal ? texts.reversal.replace('{source}', source) : source
}
