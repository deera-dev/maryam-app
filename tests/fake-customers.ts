import type { StaffRole } from '@/shared/current-staff'
import { known } from './fake-buyers'
import { openOrders } from './fake-orders'

const listed = {
  ...known,
  channels: ['online', 'store'],
  purchases: 3,
  total: 750_000,
  unpaid: 120_000,
  last_bought_on: '2026-12-25',
  archived_at: null as string | null,
}
const reseller = {
  ...listed,
  id: 'dewi-person',
  name: 'Bu Dewi',
  phone: '0812000',
  regions: ['Contoh Timur'],
  channels: ['reseller'],
}
const purchase = (id: string, kind: string, amount: number) => ({
  id,
  kind,
  document_number:
    { order: 'PS-2612-0001', sale: 'ST-2612-0001' }[kind] ?? 'RT-2612-0001',
  location_name: 'Toko 1',
  happened_on: '2026-12-25',
  pieces: kind === 'sale_return' ? -1 : 2,
  amount,
  unpaid: kind === 'order' ? 120_000 : 0,
  order_status: kind === 'order' ? 'sent' : null,
  voided_at: null,
})

export function openCustomers(path: string, role: StaffRole = 'admin') {
  const opened = openOrders(path, role)
  const entries = [
    {
      id: 'ani-old',
      name: 'Ani toko',
      phone: '0813 0000 2222',
      address: null,
      purchases: 1,
    },
  ]
  Object.assign(opened.server.state.answers, {
    'GET /rest/v1/customers': () => [[listed]],
    'POST /rest/v1/rpc/list_customers': () => [[listed, reseller]],
    'POST /rest/v1/rpc/get_customer': ({ customer_id }: { customer_id: string }) => {
      const person = customer_id === 'dewi-person' ? reseller : listed
      return [
        [
          {
            ...person,
            returned: 100_000,
            first_bought_on: '2026-12-01',
            created_at: '2026-12-01T03:00:00Z',
            created_by_name: 'Rina',
            resellers:
              person === reseller
                ? [{ id: 'dewi', name: 'Bu Dewi', region: 'Contoh Timur' }]
                : [],
            merged_entries: person === reseller ? [] : entries,
          },
        ],
      ]
    },
    'POST /rest/v1/rpc/list_customer_purchases': () => [
      [
        purchase('order', 'order', 520_000),
        purchase('sale', 'sale', 330_000),
        purchase('return', 'sale_return', -100_000),
      ],
    ],
    'POST /rest/v1/rpc/save_customer': () => [null, 204],
    'POST /rest/v1/rpc/set_customer_archived': () => [null, 204],
    'POST /rest/v1/rpc/merge_customers': ({ merged_id }: { merged_id: string }) => [
      merged_id,
    ],
    'POST /rest/v1/rpc/separate_customer': () => {
      entries.pop()
      return [null, 204]
    },
  })
  return opened
}
