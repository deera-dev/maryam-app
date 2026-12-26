type Item = { quantity: number }
type Voided = { voided_at: string | null }

const day = '2026-12-26T04:20:00Z'

export const orderReturnSummary = {
  id: 'return',
  document_number: 'RP-2612-0001',
  total: 91_667,
  reason: 'Sobek',
  created_at: day,
  pieces: 1,
}

export function orderedLines(returned: number) {
  const line = (id: string, unit: string, items: object[]) => ({
    id,
    code: 'W-002-WLF',
    period_label: null,
    size_name: 'Midi',
    unit,
    price: 100_000,
    items,
  })
  return [
    line('sets', 'color_set', [
      { id: 'set-black', color_name: '1 · Hitam', quantity: 2, returned },
      { id: 'set-white', color_name: '2 · Putih', quantity: 2, returned: 0 },
    ]),
    line('singles', 'single_piece', [
      { id: 'single-black', color_name: '1 · Hitam', quantity: 2, returned: 0 },
    ]),
  ]
}

export function fakeOrderReturns(isPaid: boolean) {
  const state: Voided = { voided_at: null }
  const listed = () => ({
    id: 'return',
    document_number: 'RP-2612-0001',
    order_number: 'PS-2612-0001',
    customer_name: 'Bu Dewi',
    location_name: 'Gudang barang jadi',
    reason: 'Sobek',
    pieces: 1,
    total: 91_667,
    voided_at: state.voided_at,
    created_at: day,
    created_by_name: 'Rina',
  })
  const opened = () => ({
    ...listed(),
    sales_order_id: 'order',
    refunded: 91_667,
    refund_account_name: 'Laci depan',
    voided_by_name: 'Rina',
    void_reason: 'Salah hitung',
    can_void: state.voided_at === null,
    own_void_until: null,
    lines: [
      {
        id: 'line',
        code: 'W-002-WLF',
        period_label: null,
        size_name: 'Midi',
        price: 100_000,
        quantity: 1,
        amount: 100_000,
        items: [{ id: 'back', color_name: '1 · Hitam', quantity: 1 }],
      },
    ],
  })
  return {
    'POST /rest/v1/rpc/preview_order_return': ({ items }: { items: Item[] }) => {
      const pieces = items.reduce((sum, { quantity }) => sum + quantity, 0)
      const total = pieces * 91_667
      return [[{ total, money_back: isPaid ? total : 0 }]]
    },
    'POST /rest/v1/rpc/record_order_return': () => [null, 204],
    'POST /rest/v1/rpc/list_order_returns': () => [
      [
        listed(),
        { ...listed(), id: 'old', document_number: 'RP-2612-0000', voided_at: day },
      ],
    ],
    'POST /rest/v1/rpc/get_order_return': () => [[opened()]],
    'POST /rest/v1/rpc/void_order_return': () => {
      state.voided_at = day
      return [null, 204]
    },
  }
}
