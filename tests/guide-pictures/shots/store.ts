import { choose, pick, pickMany, type Shots, tap, type } from '../shot'

export const storeShots: Shots = {
  sell: {
    who: 'rina',
    path: '/sales/new',
    before: [tap(/^Midi Rp 185/), tap(/^Midi Rp 210/)],
    marks: { 2: /^Midi Rp 185/, 3: 'Keranjang' },
  },
  sellPieces: {
    who: 'rina',
    path: '/sales/new',
    before: [tap('Satuan W-001-WLF'), tap('Midi')],
    marks: { 2: 'Midi', 3: 'Harga per pcs', 4: 'Masukkan' },
  },
  sales: { who: 'rina', path: '/sales', marks: { 1: /^Cari nomor struk/ } },
  returns: {
    who: 'rina',
    path: '/sales/$id/return',
    about: ['sale', 'one'],
    before: [tap('Semuanya kembali')],
    marks: { 3: 'Semuanya kembali', 5: 'Simpan' },
  },
  closeDrawer: {
    who: 'rina',
    path: '/cash-closings/new',
    before: [type('Uang di laci sekarang', '870000')],
    marks: { 2: 'Uang di laci sekarang', 3: 'Simpan' },
  },
}

export const deliveryShots: Shots = {
  receiveFinished: {
    who: 'agus',
    path: '/finishing/batches/$id/receive',
    about: ['batch', 'two'],
    marks: { 3: 'Semua sesuai' },
  },
  shipGoods: {
    who: 'agus',
    path: '/deliveries/new',
    before: [
      choose('Dari', 'Gudang barang jadi'),
      choose('Ke', 'Toko 2'),
      pickMany('Kode model', /W-001-WLF/),
    ],
    from: 'Dari',
    marks: { 2: 'Dari', 5: 'Simpan' },
  },
  receiveDelivery: {
    who: 'rina',
    path: '/deliveries/$id/receive',
    about: ['delivery', 'two'],
    marks: { 3: 'Semua sesuai' },
  },
  deliveryDifferences: {
    who: 'sari',
    path: '/deliveries/$id',
    about: ['delivery', 'short'],
    from: 'Cek dulu ke pengirim dan penerima, lalu pilih yang benar.',
    marks: { 3: 'Memang tidak ada' },
  },
  newOrder: {
    who: 'agus',
    path: '/orders/new',
    before: [pick('Reseller', /Bu Ani/), pickMany('Kode model', /W-001-WLF/)],
    from: 'Dikirim dari',
    marks: { 5: 'Simpan' },
  },
  sendOrder: {
    who: 'agus',
    path: '/orders/$id',
    about: ['sales order', 'new'],
    marks: { 2: 'Sudah dikemas', 3: 'Kirim' },
  },
  orderPayments: {
    who: 'agus',
    path: '/orders/$id',
    about: ['sales order', 'sent'],
    before: [tap('Catat pembayaran')],
    marks: { 3: 'Jumlah uang', 4: 'Simpan' },
  },
  orderReturns: {
    who: 'agus',
    path: '/orders/$id/return',
    about: ['sales order', 'sent'],
    before: [tap('Semuanya kembali')],
    marks: { 2: 'Semuanya kembali', 4: 'Simpan' },
  },
  resellers: {
    who: 'agus',
    path: '/resellers/new',
    before: [type('Nama reseller', 'Bu Sinta'), type('Wilayah', 'Surabaya')],
    marks: { 2: 'Nama reseller' },
  },
  customers: { who: 'agus', path: '/customers', marks: { 1: /^Cari nama/ } },
}
