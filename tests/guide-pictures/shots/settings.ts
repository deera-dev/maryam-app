import { type Shots, tap, type } from '../shot'

export const settingsShots: Shots = {
  brand: { who: 'sari', path: '/settings/brand', marks: { 2: 'Nama brand' } },
  locations: {
    who: 'sari',
    path: '/settings/locations/new',
    before: [type('Nama lokasi', 'Toko 3')],
    marks: { 2: 'Nama lokasi', 3: 'Simpan' },
  },
  cashAccounts: {
    who: 'sari',
    path: '/settings/cash-accounts/new',
    before: [type('Nama akun', 'Laci Toko 3')],
    marks: { 2: 'Jenis', 4: 'Simpan' },
  },
  sizes: {
    who: 'sari',
    path: '/settings/sizes',
    marks: { 2: 'Tambah ukuran', 3: 'Atur urutan' },
  },
  cutters: {
    who: 'sari',
    path: '/settings/cutters/new',
    before: [type('Nama tukang potong', 'Slamet')],
    marks: { 2: 'Nama tukang potong', 3: 'Inisial', 4: 'Simpan' },
  },
  sewingRates: {
    who: 'sari',
    path: '/settings/wage-rates',
    before: [tap('Ubah')],
    from: 'S (mudah)',
    marks: { 2: 'S (mudah)', 3: 'Berlaku mulai' },
  },
  finishingRates: {
    who: 'sari',
    path: '/settings/finishing-rates',
    before: [tap('Ubah umum')],
    marks: { 2: 'Setrika', 3: 'Khusus model' },
  },
  cuttingRates: {
    who: 'sari',
    path: '/settings/cutting-rates',
    before: [tap('Ubah')],
    from: 'Ubah',
    marks: { 2: '1x gelaran', 3: 'Berlaku mulai' },
  },
  fixedCosts: {
    who: 'dewi',
    path: '/settings/fixed-costs',
    before: [tap('Ubah')],
    marks: { 4: 'Berlaku mulai' },
  },
  standardCosts: {
    who: 'dewi',
    path: '/settings/standard-costs',
    before: [
      type('Harga satuan, baris 1', '700'),
      type('Harga satuan, baris 2', '500'),
      type('Harga satuan, baris 3', '100'),
    ],
    marks: { 2: 'Harga satuan, baris 1', 3: 'Jumlah per baju, baris 1', 5: 'Simpan' },
  },
  names: { who: 'sari', path: '/settings/names/colors', marks: { 2: 'Tambah warna' } },
  yearClosing: {
    who: 'dewi',
    path: '/settings/year-closing',
    marks: { 3: /^Tutup buku / },
  },
  payKinds: {
    who: 'sari',
    path: '/settings/names/addition_kinds',
    marks: { 2: 'Tambah jenis tambahan' },
  },
  printer: {
    who: 'rina',
    path: '/settings/printing',
    marks: { 2: 'Pilih printer', 4: 'Lebar kertas' },
  },
  printShift: { who: 'ratna', path: '/print/shift', marks: { 2: 'Cetak halaman uji' } },
}

export const generalShots: Shots = {
  signIn: {
    path: '/sign-in',
    before: [type('Nama pengguna', 'lilis')],
    marks: { 1: 'Daftar', 4: 'Masuk' },
  },
  forgotPassword: {
    path: '/forgot-password',
    before: [type('Nama pengguna', 'lilis')],
    marks: { 2: 'Minta kata sandi baru' },
  },
  install: { who: 'rina', path: '/account', marks: { 1: 'Pasang di HP' } },
  home: {
    who: 'ratna',
    path: '/',
    marks: { 1: /^Terima setoran/, 2: 'Menunggu', 3: /kode belum punya kartu/ },
  },
  search: {
    who: 'ratna',
    path: '/search?q=kasbon',
    marks: { 1: 'Cari', 2: 'Cari apa saja', 3: /^Catat kasbon/ },
  },
  lists: {
    who: 'sari',
    path: '/sewing-cards',
    marks: { 1: /^Cari nomor kartu/, 2: 'Filter', 3: 'Terbaru', 4: 'Unduh' },
  },
  drafts: { who: 'sari', path: '/account/drafts', marks: {} },
  undo: {
    who: 'rina',
    path: '/sales/$id',
    about: ['sale', 'three'],
    from: 'Total',
    marks: { 2: 'Batalkan penjualan' },
  },
  notifications: {
    who: 'rina',
    path: '/notifications',
    marks: { 2: 'Nyalakan notifikasi' },
  },
  account: {
    who: 'rina',
    path: '/account',
    marks: { 2: 'Profil', 3: 'Ganti kata sandi', 4: 'Tampilan', 5: 'Teks besar' },
  },
  reportProblem: {
    who: 'rina',
    path: '/account',
    before: [tap('Laporkan masalah')],
    marks: { 3: 'Kirim' },
  },
}
