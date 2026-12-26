import type { StaffRole } from '@/shared/current-staff'
import { buyerAnswers } from './fake-buyers'
import { fakeOrderReturns, orderedLines, orderReturnSummary } from './fake-order-returns'
import { openStock } from './fake-stock'
import { orderedModels, reseller, sellableItems } from './sample-order-goods'

type Status = 'new' | 'packed' | 'sent' | 'received' | 'voided'
type Payment = { id: string; amount: number; credit_order_number?: string }
type Change = {
  status?: Status
  paid?: number
  inStock?: number
  returned?: number
  credit?: number
  debtLimit?: number | null
}

const statusOrder: Status[] = ['new', 'packed', 'sent', 'received']
const day = '2026-12-25T07:20:00Z'

export function openOrders(
  path: string,
  role: StaffRole = 'admin',
  {
    status = 'new',
    paid = 0,
    inStock = 5,
    returned = 0,
    credit = 0,
    debtLimit = null,
  }: Change = {},
) {
  const opened = openStock(path, role)
  const payments: Payment[] = paid ? [{ id: 'first-payment', amount: paid }] : []
  let shipping = {
    courier: null as string | null,
    tracking_number: null as string | null,
  }
  const reached = (step: Status) =>
    status !== 'voided' && statusOrder.indexOf(status) >= statusOrder.indexOf(step)
  const total = 570_000 - returned * 91_667
  let isAllowed = false
  const isOver = () => debtLimit !== null && debtLimit < 700_000 && !isAllowed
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
    total_price: total,
    paid: paidSoFar(),
    unpaid: total - paidSoFar(),
    payment_status: ['unpaid', 'partly_paid', 'paid'][
      Number(paidSoFar() > 0) + Number(paidSoFar() >= total)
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
    models: orderedModels(inStock),
    returned_quantity: returned,
    returned_price: returned * 91_667,
    can_return: role !== 'finance' && (status === 'sent' || status === 'received'),
    lines: orderedLines(returned),
    returns: returned ? [orderReturnSummary] : [],
    credit,
    debt_limit: debtLimit,
    debt_if_sent: debtLimit === null ? null : 700_000,
    is_over_limit: isOver(),
    can_allow: isOver() && role === 'admin',
    allowed_at: isAllowed ? day : null,
    allowed_by_name: 'Rina',
    payments: payments.map((payment) => ({
      credit_order_number: null,
      ...payment,
      paid_on: '2026-12-25',
      cash_account_name: payment.credit_order_number ? null : 'Laci depan',
      created_by_name: 'Rina',
      can_void: true,
      own_void_until: null,
    })),
  })
  const move = (next: Status) => () => {
    status = next
    return [null, 204]
  }
  Object.assign(opened.server.state.answers, fakeOrderReturns(paid > 0), {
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
    'POST /rest/v1/rpc/record_order_refund': () => {
      payments.push({ id: 'refund', amount: total - paidSoFar() })
      return [null, 204]
    },
    'POST /rest/v1/rpc/use_reseller_credit': () => {
      payments.push({ id: 'credit', amount: credit, credit_order_number: 'PS-2612-0007' })
      return [null, 204]
    },
    'POST /rest/v1/rpc/allow_over_debt_limit': () => {
      isAllowed = true
      return [null, 204]
    },
    'POST /rest/v1/rpc/get_reseller_debt': () => [
      [
        {
          debt_limit: debtLimit,
          unpaid: 250_000,
          debt: 700_000,
          credit,
          can_change_limit: role === 'admin',
        },
      ],
    ],
    'POST /rest/v1/rpc/set_reseller_debt_limit': (sent: { debt_limit?: number }) => {
      debtLimit = sent.debt_limit ?? null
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
