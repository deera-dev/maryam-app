import { choose, pick, pickMany, type Shots, tap, type } from '../shot'

export const sewingShots: Shots = {
  makeCards: {
    who: 'ratna',
    path: '/sewing/cards/new',
    before: [choose('Tingkat upah semua', 'M (sedang)'), type('Isi satu ikat', '12')],
    marks: { 2: 'Tingkat upah semua', 3: 'Isi satu ikat', 4: 'H-003-CRT', 5: 'Simpan' },
  },
  sewingCards: { who: 'ratna', path: '/sewing-cards', marks: { 1: /^Cari nomor kartu/ } },
  handIns: {
    who: 'ratna',
    path: '/sewing/scan',
    before: [
      pick('Penjahit yang setor', /Yati/),
      type('Nomor kartu', '021'),
      tap('Masukkan'),
      type('Nomor kartu', '019'),
      tap('Masukkan'),
    ],
    from: 'Penjahit yang setor',
    marks: { 2: 'Penjahit yang setor', 3: 'Nomor kartu', 4: /^Bagus/ },
  },
  sewingFaults: {
    who: 'sari',
    path: '/sewing/scan',
    before: [
      pick('Penjahit yang setor', /Dedi/),
      type('Nomor kartu', '022'),
      tap('Masukkan'),
      tap(/^Bagus/),
    ],
    from: 'Nomor kartu',
    marks: {},
  },
}

export const finishingShots: Shots = {
  finishingWork: {
    who: 'lina',
    path: '/finishing/work/new',
    before: [
      pick('Kode model', /W-002-WLF/),
      choose('Semua dikerjakan oleh', '31 · Wati'),
    ],
    marks: { 1: 'Kode model', 2: 'Semua dikerjakan oleh', 5: 'Simpan' },
  },
  finishingDefects: {
    who: 'lina',
    path: '/finishing/defects/new',
    before: [pick('Kode model', /W-002-WLF/)],
    marks: { 2: 'Kode model', 3: 'Bisa diperbaiki', 5: 'Simpan' },
  },
  handOver: {
    who: 'lina',
    path: '/finishing/batches/new',
    before: [pickMany('Kode model', /W-002-WLF/)],
    from: 'Tempat tujuan',
    marks: { 2: 'Tempat tujuan', 5: 'Simpan' },
  },
  finishingWages: {
    who: 'lina',
    path: '/finishing/workers',
    marks: { 1: 'Upah berjalan', 2: /Wati/, 3: 'Hasil kerja' },
  },
}

export const payShots: Shots = {
  payWages: {
    who: 'ratna',
    path: '/payroll',
    from: /^Total untuk/,
    marks: { 2: /^Potong kasbon/, 3: 'Kunci upah minggu ini' },
  },
  payPrints: {
    who: 'ratna',
    path: '/payroll',
    from: 'Kunci upah minggu ini',
    marks: { 3: 'Rekap setoran' },
  },
  workers: {
    who: 'ratna',
    path: '/workers/new',
    before: [type('Kode', '40'), type('Nama pekerja', 'Lilis')],
    marks: { 2: 'Kode', 3: 'Nama pekerja', 4: 'Simpan' },
  },
  manyWorkers: {
    who: 'ratna',
    path: '/workers/fill',
    before: [
      type('Kode, baris 1', '40'),
      type('Nama pekerja, baris 1', 'Lilis'),
      type('Nama bank atau dompet, baris 1', 'DANA'),
    ],
    from: 'Tempel dari Excel',
    marks: { 2: /^Kode, baris 1/, 4: 'Simpan' },
  },
  cashAdvances: {
    who: 'ratna',
    path: '/cash-advances/new',
    before: [pick('Pekerja', /Yati/), type('Jumlah', '200000')],
    marks: { 2: 'Pekerja', 3: 'Ikut upah Sabtu', 4: 'Simpan' },
  },
  payAdjustments: {
    who: 'ratna',
    path: '/pay-adjustments/new',
    before: [
      pick('Pekerja', /Yati/),
      choose('Jenis tambahan', 'Lembur'),
      type('Jumlah', '50000'),
      type('Alasan', 'Toko ramai'),
    ],
    from: 'Tambahan atau potongan',
    marks: { 2: 'Jenis tambahan', 3: 'Alasan', 4: 'Simpan' },
  },
  deductions: {
    who: 'dewi',
    path: '/deductions',
    from: 'Filter',
    marks: { 3: 'Potong upah' },
  },
  salaries: {
    who: 'dewi',
    path: '/salaries',
    marks: { 1: 'Desember 2026', 3: /^Bayar gaji/ },
  },
  staffAdvances: {
    who: 'dewi',
    path: '/staff-advances/new',
    marks: { 3: 'Simpan' },
  },
}
