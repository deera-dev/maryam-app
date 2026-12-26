export const reseller = {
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
const orderedItem = (color: string, name: string, in_stock: number) => ({
  id: `${color}-midi`,
  color_name: name,
  size_id: 'midi',
  size_name: 'Midi',
  sent: 3,
  in_stock,
})

export const orderedModels = (inStock: number) => [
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
    singles: [{ ...orderedItem('black', '1 · Hitam', 5), quantity: 2, price: 100_000 }],
    items: [
      orderedItem('black', '1 · Hitam', inStock),
      orderedItem('white', '2 · Putih', 3),
    ],
  },
]
