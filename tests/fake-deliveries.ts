import type { StaffRole } from '@/shared/current-staff'
import { openStock } from './fake-stock'

const item = (id: string, color_name: string, size_name: string, sent: number) => ({
  id,
  color_name,
  size_id: size_name.toLowerCase(),
  size_name,
  sent,
  received: null as number | null,
  reason: null as string | null,
  reason_note: null as string | null,
  settlement: null as string | null,
  settled_by_name: null as string | null,
})

type Change = {
  status?: 'sent' | 'difference' | 'received' | 'voided'
  received?: [number, number]
}

export function openDeliveries(
  path: string,
  role: StaffRole = 'admin',
  { status = 'sent', received }: Change = {},
) {
  const opened = openStock(path, role)
  const isAdmin = role === 'admin'
  const items = [
    item('black-midi', '1 · Hitam', 'Midi', 5),
    item('white-midi', '2 · Putih', 'Midi', 3),
  ]
  const receive = (amounts: number[]) =>
    items.forEach((line, index) => {
      line.received = amounts[index] ?? null
      line.reason = line.received === line.sent ? null : 'lost'
    })
  if (received) receive(received)
  const delivery = () => ({
    id: 'delivery',
    document_number: 'SJ-2612-0001',
    from_name: 'Gudang barang jadi',
    to_name: 'Toko 1',
    to_address: 'Blok A',
    status,
    quantity: 8,
    note: 'Mobil pagi',
    created_at: '2026-12-25T07:20:00Z',
    created_by_name: 'Rina',
    received_at: ['difference', 'received'].includes(status)
      ? '2026-12-25T08:00:00Z'
      : null,
    received_by_name: 'Tuti',
    voided_at: status === 'voided' ? '2026-12-25T08:10:00Z' : null,
    voided_by_name: 'Rina',
    void_reason: 'Mobilnya mogok',
    can_receive: status === 'sent' && role !== 'distribution',
    can_settle: status === 'difference' && isAdmin,
    can_void: status === 'sent',
    own_void_until: null,
    can_undo_receipt: ['difference', 'received'].includes(status) && isAdmin,
    own_undo_until: null,
    models: [
      {
        id: 'first',
        code: 'W-002-WLF',
        period_label: null,
        period_name: '2027',
        sent: 8,
        items,
      },
    ],
  })
  Object.assign(opened.server.state.answers, {
    'GET /rest/v1/staff_locations': () => [[{ location_id: 'store' }]],
    'GET /rest/v1/brand_settings': () => [
      { address: 'Blok F', whatsapp_number: '62812', document_footer: 'Terima kasih' },
    ],
    'POST /rest/v1/rpc/list_delivery_notes': () => [[delivery()]],
    'POST /rest/v1/rpc/get_delivery_note': () => [[delivery()]],
    'POST /rest/v1/rpc/send_goods': () => [null, 204],
    'POST /rest/v1/rpc/receive_goods': ({
      received: lines,
    }: {
      received: { quantity: number }[]
    }) => {
      receive(lines.map(({ quantity }) => quantity))
      status = 'difference'
      return [null, 204]
    },
    'POST /rest/v1/rpc/settle_delivery_difference': ({
      product_item_id,
      settlement,
    }: {
      product_item_id: string
      settlement: string
    }) => {
      const line = items.find(({ id }) => id === product_item_id)
      if (line) Object.assign(line, { settlement, settled_by_name: 'Sari' })
      return [null, 204]
    },
    'POST /rest/v1/rpc/undo_goods_receipt': () => {
      status = 'sent'
      return [null, 204]
    },
    'POST /rest/v1/rpc/void_delivery': () => {
      status = 'voided'
      return [null, 204]
    },
  })
  return opened
}
