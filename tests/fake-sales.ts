import type { StaffBrand } from '@/shared/current-staff'
import { buyerAnswers } from './fake-buyers'
import { choiceAnswers } from './fake-choices'
import { fakeMasters } from './fake-masters'
import { openApp } from './fake-supabase'
import { sampleReturn, sampleSale, sampleStore, sellableModels } from './sample-sales'

type Setup = {
  brand?: Partial<StaffBrand>
  own?: string[]
  sale?: Partial<ReturnType<typeof sampleSale>>
  stock?: number
}

function holding(model: (typeof sellableModels)[number], quantity: number) {
  const sizes = model.sizes.map((size) => ({
    ...size,
    quantity: quantity * size.colors.length,
    set_count: quantity,
    colors: size.colors.map((color) => ({ ...color, quantity })),
  }))
  return { ...model, sizes }
}

export function openSales(
  path: string,
  { brand = { roles: ['cashier'] }, own = ['store'], sale = {}, stock }: Setup = {},
) {
  const server = fakeMasters('locations', [], brand)
  const opened = { ...sampleSale(), ...sale }
  const returned = sampleReturn()
  Object.assign(server.state.answers, {
    ...choiceAnswers,
    ...buyerAnswers(false),
    'GET /rest/v1/sales': () => [[{ customer_id: 'ani' }]],
    'GET /rest/v1/sizes': () => [[{ id: 'midi', name: 'Midi' }]],
    'GET /rest/v1/locations': (_body: never, query: URLSearchParams) => [
      [sampleStore('store', 'Toko 1'), sampleStore('other', 'Toko 2')].filter(
        ({ id }) => (query.get('id') ?? `eq.${id}`) === `eq.${id}`,
      ),
    ],
    'GET /rest/v1/brand_settings': () => [
      [{ whatsapp_number: '0812', document_footer: 'Terima kasih' }],
    ],
    'GET /rest/v1/staff_locations': () => [own.map((location_id) => ({ location_id }))],
    'POST /rest/v1/rpc/list_sellable_models': ({ search }: { search: string }) => [
      sellableModels
        .filter(({ code }) => code.toLowerCase().includes(search.toLowerCase()))
        .map((model) => (stock ? holding(model, stock) : model)),
    ],
    'POST /rest/v1/rpc/record_sale': ({ draft_id }: { draft_id?: string }) => {
      const place = server.drafts.kept.findIndex(({ id }) => id === draft_id)
      if (place >= 0) server.drafts.kept.splice(place, 1)
      return [null, 204]
    },
    'POST /rest/v1/rpc/get_sale': () => [[opened]],
    'POST /rest/v1/rpc/list_sales': () => [
      [opened, { ...opened, id: 'plain', customer_name: null, status: 'voided' }],
    ],
    'POST /rest/v1/rpc/preview_sales_return': ({
      items,
    }: {
      items: { quantity: number }[]
    }) => [items.reduce((sum, { quantity }) => sum + quantity, 0) * 233_333],
    'POST /rest/v1/rpc/record_sales_return': () => [null, 204],
    'POST /rest/v1/rpc/list_sales_returns': () => [
      [returned, { ...returned, id: 'gone', voided_at: '2026-12-26T05:20:00Z' }],
    ],
    'POST /rest/v1/rpc/get_sales_return': () => [[returned]],
    'POST /rest/v1/rpc/void_sales_return': () => {
      Object.assign(returned, {
        can_void: false,
        voided_at: '2026-12-26T04:25:00Z',
        voided_by_name: 'Rina',
        void_reason: 'Salah hitung',
      })
      return [null, 204]
    },
    'POST /rest/v1/rpc/list_sale_staff': () => [[{ id: 'rina', name: 'Rina' }]],
    'POST /rest/v1/rpc/void_sale': () => {
      Object.assign(opened, {
        status: 'voided',
        can_void: false,
        voided_at: '2026-12-26T03:25:00Z',
        voided_by_name: 'Rina',
        void_reason: 'Salah barang',
      })
      return [null, 204]
    },
  })
  return { server, user: openApp(path) }
}
