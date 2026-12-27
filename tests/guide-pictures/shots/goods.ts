import { choose, enter, pick, type Shots, tap, type } from '../shot'

export const productShots: Shots = {
  products: {
    who: 'agus',
    path: '/products',
    from: 'Filter',
    marks: { 2: /^W-003-WLF/ },
  },
  productPhotos: {
    who: 'agus',
    path: '/products/$id',
    about: ['model', 'W-001-WLF'],
    marks: { 2: 'Tambah foto' },
  },
  prices: {
    who: 'dewi',
    path: '/products/prices',
    before: [tap(/^Tambah 5 kode/)],
    marks: { 3: /^Midi, baris 1/, 4: /^Isi baris kosong/, 5: 'Simpan' },
  },
  costs: {
    who: 'dewi',
    path: '/products/$id',
    about: ['model', 'H-001-CRT'],
    before: [tap('HPP')],
    from: 'HPP',
    marks: { 4: 'Isi HPP' },
  },
  setCosts: {
    who: 'dewi',
    path: '/products/$id/costs',
    about: ['model', 'W-003-WLF'],
    before: [
      tap('Tambah kain atau puring'),
      (page) => page.getByLabel(/^Nama, Kain dan puring/).fill('Puring'),
      type('Dipakai, Puring', '350'),
      choose('Diukur dalam, Puring', 'Cm'),
      type('Untuk berapa baju, Puring', '4'),
      type('Harga per yard, Puring', '15000'),
    ],
    from: 'Nama, Puring',
    marks: { 3: 'Dipakai, Puring', 5: 'Simpan' },
  },
  fillCosts: {
    who: 'dewi',
    path: '/products/costs/fill',
    before: [tap(/yang belum lengkap$/)],
    marks: { 3: /^Upah potong, baris 1/, 6: 'Simpan' },
  },
  goodsMinimums: {
    who: 'sari',
    path: '/products/$id/minimums',
    about: ['model', 'W-001-WLF'],
    marks: { 2: 'Midi', 3: 'Simpan' },
  },
  stockCounts: {
    who: 'rina',
    path: '/stock/counts/new',
    before: [choose('Lokasi', 'Toko 1')],
    marks: { 2: 'Lokasi' },
  },
  stockMovements: {
    who: 'agus',
    path: '/stock/movements',
    marks: { 2: 'Filter' },
  },
  openingStock: {
    who: 'agus',
    path: '/stock/openings/new',
    before: [choose('Lokasi', 'Gudang barang jadi'), enter('Kode model', 'W-002')],
    marks: {
      2: 'Lokasi',
      3: /^Kode model, baris 1/,
      4: 'Tempel dari Excel',
      5: 'Simpan',
    },
  },
}

export const materialShots: Shots = {
  receiveFabric: {
    who: 'budi',
    path: '/fabrics/receive',
    before: [
      enter('Bahan', 'wolf'),
      type('Jumlah, baris 1', '30'),
      type('Harga per yard, baris 1', '22000'),
    ],
    marks: { 2: /^Bahan, baris 1/, 5: 'Simpan' },
  },
  newFabric: {
    who: 'budi',
    path: '/fabrics/new',
    before: [type('Nama bahan', 'Toyobo')],
    marks: { 2: 'Nama bahan', 3: 'Singkatan', 4: 'Simpan' },
  },
  fabricStock: { who: 'budi', path: '/fabrics', from: 'Unduh', marks: { 1: /WF 10/ } },
  cutFabrics: {
    who: 'budi',
    path: '/fabrics/cuts',
    from: 'Tempel dari Excel',
    marks: { 2: /^Terpakai, baris 1/, 3: /^Hasil potong, baris 1/, 4: 'Simpan' },
  },
  fabricOpenings: {
    who: 'budi',
    path: '/fabrics/openings/new',
    before: [
      enter('Bahan', 'wolf'),
      type('Jumlah, baris 1', '30'),
      type('Harga per yard, baris 1', '22000'),
    ],
    marks: { 2: /^Bahan, baris 1/, 4: 'Simpan' },
  },
  buySupply: {
    who: 'sari',
    path: '/supplies/buy',
    before: [
      enter('Alat', 'kancing'),
      type('Jumlah, baris 1', '10'),
      type('Total harga, baris 1', '120000'),
    ],
    marks: { 2: /^Alat, baris 1/, 4: 'Simpan' },
  },
  useSupply: {
    who: 'sari',
    path: '/supplies/use',
    from: 'Samakan ke kode lain',
    before: [
      enter('Kode model', 'W-002'),
      enter('Alat', 'kancing'),
      type('Per baju, baris 1', '6'),
    ],
    marks: { 2: /^Kode model, baris 1/, 3: /^Per baju, baris 1/, 5: 'Simpan' },
  },
  supplies: {
    who: 'sari',
    path: '/supplies',
    from: 'Filter',
    marks: { 2: 'Filter', 3: /Label Maryam/ },
  },
  supplyOpenings: {
    who: 'sari',
    path: '/supplies/openings/new',
    before: [enter('Alat', 'benang'), type('Jumlah, baris 1', '12')],
    marks: { 2: /^Alat, baris 1/, 3: 'Simpan' },
  },
  suppliers: {
    who: 'budi',
    path: '/suppliers',
    marks: { 1: 'Tambah supplier', 3: 'Toko Kain Contoh' },
  },
}

export const cuttingShots: Shots = {
  production: {
    who: 'ratna',
    path: '/production',
    before: [tap(/^Belum ada kartu/)],
    from: /^Belum ada kartu/,
    marks: { 2: /^Belum ada kartu/ },
  },
  workOrders: {
    who: 'wawan',
    path: '/cutting/orders/new',
    before: [choose('Tukang potong', 'Wawan'), pick('Bahan utama', /Wolfis/)],
    marks: { 2: 'Tukang potong', 5: 'Simpan' },
  },
  recordCutting: {
    who: 'wawan',
    path: '/cutting/orders/$id/cut',
    about: ['order', 'open'],
    before: [type('1 · Hitam', '30')],
    from: 'Tanggal potong',
    marks: { 3: '1 · Hitam', 6: 'Simpan' },
  },
  correctCutting: {
    who: 'wawan',
    path: '/products/$id/correct',
    about: ['model', 'W-003-WLF'],
    marks: { 4: 'Simpan' },
  },
  fillSpreads: {
    who: 'wawan',
    path: '/cutting/spreads',
    before: [type(/^Jumlah gelaran, baris 1/, '2')],
    marks: { 2: /^Jumlah gelaran, baris 1/, 3: 'Simpan' },
  },
  besideDoubleco: { who: 'budi', path: '/', marks: { 3: /kainnya/ } },
}
