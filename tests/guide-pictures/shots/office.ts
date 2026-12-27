import { choose, type Shots, tap, type } from '../shot'

export const moneyShots: Shots = {
  recordCash: {
    who: 'maya',
    path: '/finance/entries/new',
    before: [type('Jumlah', '350000'), choose('Untuk apa', 'Listrik dan air')],
    marks: { 2: 'Uang keluar', 3: 'Jumlah', 4: 'Simpan' },
  },
  openingBalance: {
    who: 'maya',
    path: '/finance/opening',
    before: [type('Laci Toko 2', '500000')],
    marks: { 3: 'Laci Toko 2' },
  },
  transfers: {
    who: 'maya',
    path: '/finance/transfers/new',
    before: [
      choose('Dari akun', 'Laci Toko 1'),
      choose('Ke akun', 'Rekening bank'),
      type('Jumlah', '300000'),
    ],
    marks: { 2: 'Dari akun', 3: 'Jumlah', 4: 'Simpan' },
  },
  payDebt: {
    who: 'maya',
    path: '/finance/debts/pay',
    before: [choose('Supplier', 'Toko Kain Contoh')],
    marks: { 2: 'Supplier', 4: 'Simpan' },
  },
  openingDebts: {
    who: 'maya',
    path: '/finance/debts/opening',
    marks: { 2: /^Supplier, baris 1/, 3: 'Simpan' },
  },
  balances: {
    who: 'maya',
    path: '/finance/balances',
    marks: { 2: 'Harian', 3: 'Per akun' },
  },
  categories: {
    who: 'maya',
    path: '/finance/categories/new',
    before: [type('Nama kategori', 'Bensin')],
    marks: { 2: 'Nama kategori', 3: 'Biaya usaha', 4: 'Simpan' },
  },
}

export const reportShots: Shots = {
  reports: {
    who: 'maya',
    path: '/reports/sales',
    marks: { 2: 'Waktu', 3: 'Dihitung per' },
  },
  profit: {
    who: 'dewi',
    path: '/reports/profit',
    marks: { 1: 'Waktu', 2: 'Laba kotor', 3: 'Laba bersih' },
  },
  dailySummary: { who: 'dewi', path: '/daily-summary', marks: { 3: 'Hari sebelumnya' } },
}

export const peopleShots: Shots = {
  approveStaff: {
    who: 'dewi',
    path: '/staff/$id',
    about: ['staff', 'tono'],
    before: [tap('Jahit dan setor')],
    from: 'Peran',
    marks: { 2: 'Jahit dan setor', 3: 'Toko 1' },
  },
  createStaff: {
    who: 'dewi',
    path: '/staff/new',
    before: [type('Nama pengguna', 'lilis')],
    marks: { 2: 'Nama pengguna', 3: 'Peran' },
  },
  staffAccess: {
    who: 'dewi',
    path: '/staff/$id',
    about: ['staff', 'rina'],
    from: 'Toko',
    marks: { 2: 'Simpan', 3: 'Tutup akun' },
  },
  passwordRequests: {
    who: 'dewi',
    path: '/staff/password-requests',
    before: [tap(/^Lina/)],
    marks: { 3: 'Kode dari orangnya' },
  },
  history: { who: 'dewi', path: '/settings/history', marks: { 2: 'Filter' } },
  problemReports: {
    who: 'dewi',
    path: '/problem-reports',
    before: [tap(/^Struk keluar/)],
    marks: { 2: 'Mulai kerjakan' },
  },
}
