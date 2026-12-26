import type { StaffRole } from '@/shared/current-staff'
import { buyerAnswers } from './fake-buyers'
import { fakeOrderReturns } from './fake-order-returns'
import { openStock } from './fake-stock'

type Status = 'new' | 'packed' | 'sent' | 'received' | 'voided'
type Payment = { id: string; amount: number }
type Change = { status?: Status; paid?: number; inStock?: number }

const reseller = {
  id: 'dewi',
  name: 'Bu Dewi',
  customer_id: 'dewi-person',
  region: 'Contoh Timur',
  phone: '0812000',
  address: 'Jalan Contoh 1',
  archived_at: null as string | null,
  unpaid: 250_000,
}
const sellable = (color: string, name: string, size: string, quantity: number) => ({
  id: `${color}-${size.toLowerCase()}`,
  color_name: name,
  size_id: size.toLowerCase(),
  size_name: size,
  quantity,
  promised: 0,
  price: size === 'Midi' ? 100_000 : null,
})
export const sellableItems = [
  sellable('black', '1 · Hitam', 'Midi', 5),
  sellable('black', '1 · Hitam', 'Jumbo', 2),
  sellable('white', '2 · Putih', 'Midi', 3),
  sellable('white', '2 · Putih', 'Jumbo', 2),
]
const line = (color: string, name: string, in_stock: number) => ({
  id: `${color}-midi`,
  color_name: name,
  size_id: 'midi',
  size_name: 'Midi',
  sent: 3,
  in_stock,
})
const statusOrder: Status[] = ['new', 'packed', 'sent', 'received']
const day = '2026-12-25T07:20:00Z'

export function openOrders(
  path: string,
  role: StaffRole = 'admin',
  { status = 'new', paid = 0, inStock = 5 }: Change = {},
) {
  const opened = openStock(path, role)
  const payments: Payment[] = paid ? [{ id: 'first-payment', amount: paid }] : []
  let shipping = {
    courier: null as string | null,
    tracking_number: null as string | null,
  }
  const reached = (step: Status) =>
    status !== 'voided' && statusOrder.indexOf(status) >= statusOrder.indexOf(step)
  const paidSoFar = () => payments.reduce((sum, { amount }) => sum + amount, 0)
  const order = () => ({
    id: 'order',
    document_number: 'PS-2612-0001',
    kind: 'regional',
    status,
    reseller_id: 'dewi',
    customer_name: 'Bu Dewi',
    region: 'Contoh Timur',
    phone: '0812000',
    address: 'Jalan Contoh 1',
    location_id: 'warehouse',
    location_name: 'Gudang barang jadi',
    ordered_on: '2026-12-25',
    quantity: 6,
    goods_price: 600_000,
    discount: 50_000,
    shipping_fee: 20_000,
    total_price: 570_000,
    paid: paidSoFar(),
    unpaid: 570_000 - paidSoFar(),
    payment_status: ['unpaid', 'partly_paid', 'paid'][
      Number(paidSoFar() > 0) + Number(paidSoFar() === 570_000)
    ],
    note: 'Titip ke satpam',
    delivery_number: reached('sent') ? 'SJ-2612-0009' : null,
    ...shipping,
    created_at: day,
    created_by_name: 'Rina',
    packed_at: reached('packed') ? day : null,
    packed_by_name: 'Rina',
    sent_at: reached('sent') ? day : null,
    sent_by_name: 'Rina',
    received_at: reached('received') ? day : null,
    received_by_name: 'Rina',
    voided_at: status === 'voided' ? day : null,
    voided_by_name: 'Rina',
    void_reason: 'Tidak jadi',
    can_change: role !== 'finance' && status !== 'voided',
    can_take_back: status === 'sent' && role !== 'finance',
    own_take_back_until: null,
    can_void: status !== 'voided' && role !== 'finance',
    own_void_until: null,
    models: [
      {
        id: 'first',
        code: 'W-002-WLF',
        period_label: null,
        period_name: '2027',
        sent: 6,
        price: 600_000,
        sets: [
          {
            size_id: 'midi',
            size_name: 'Midi',
            set_count: 2,
            pieces: 4,
            price: 100_000,
            left_out: [{ id: 'green-midi', name: '3 · Hijau' }],
          },
        ],
        singles: [{ ...line('black', '1 · Hitam', 5), quantity: 2, price: 100_000 }],
        items: [line('black', '1 · Hitam', inStock), line('white', '2 · Putih', 3)],
      },
    ],
    payments: payments.map((payment) => ({
      ...payment,
      paid_on: '2026-12-25',
      cash_account_name: 'Laci depan',
      created_by_name: 'Rina',
      can_void: true,
      own_void_until: null,
    })),
  })
  const move = (next: Status) => () => {
    status = next
    return [null, 204]
  }
  Object.assign(opened.server.state.answers, fakeOrderReturns(), {
    ...buyerAnswers(true),
    'GET /rest/v1/brand_settings': () => [
      { address: 'Blok F', whatsapp_number: '62812', document_footer: 'Terima kasih' },
    ],
    'GET /rest/v1/cash_accounts': () => [
      [{ id: 'drawer', name: 'Laci depan', archived_at: null }],
    ],
    'GET /rest/v1/sales_orders': () => [[{ customer_id: 'dewi-person' }]],
    'GET /rest/v1/resellers': () => [[reseller]],
    'POST /rest/v1/rpc/list_reseller_regions': () => [['Contoh Timur', 'Contoh Barat']],
    'POST /rest/v1/rpc/list_resellers': () => [[reseller]],
    'POST /rest/v1/rpc/save_reseller': () => [null, 204],
    'POST /rest/v1/rpc/set_reseller_archived': () => [null, 204],
    'POST /rest/v1/rpc/list_sellable_items': () => [sellableItems],
    'POST /rest/v1/rpc/list_sales_orders': () => [[order()]],
    'POST /rest/v1/rpc/get_sales_order': () => [[order()]],
    'POST /rest/v1/rpc/save_sales_order': () => [null, 204],
    'POST /rest/v1/rpc/pack_sales_order': move('packed'),
    'POST /rest/v1/rpc/send_sales_order': (sent: typeof shipping) => {
      shipping = { courier: sent.courier, tracking_number: sent.tracking_number }
      return move('sent')()
    },
    'POST /rest/v1/rpc/receive_sales_order': move('received'),
    'POST /rest/v1/rpc/step_back_sales_order': () =>
      move(statusOrder[statusOrder.indexOf(status) - 1] ?? 'new')(),
    'POST /rest/v1/rpc/void_sales_order': move('voided'),
    'POST /rest/v1/rpc/record_order_payment': ({ amount }: Payment) => {
      payments.push({ id: `payment-${payments.length}`, amount })
      return [null, 204]
    },
    'POST /rest/v1/rpc/void_order_payment': ({ payment_id }: { payment_id: string }) => {
      payments.splice(
        payments.findIndex(({ id }) => id === payment_id),
        1,
      )
      return [null, 204]
    },
  })
  return opened
}
