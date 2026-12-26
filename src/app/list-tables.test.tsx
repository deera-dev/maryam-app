import { expect, it } from 'vitest'
import { openCustomers } from '../../tests/fake-customers'
import { openDeliveries } from '../../tests/fake-deliveries'
import { fakeMasters } from '../../tests/fake-masters'
import { openOrders } from '../../tests/fake-orders'
import { openPayroll } from '../../tests/fake-payroll'
import { openSalaries } from '../../tests/fake-salaries'
import { openSewing } from '../../tests/fake-sewing'
import { openStock } from '../../tests/fake-stock'
import { openCounts } from '../../tests/fake-stock-counts'
import { openApp } from '../../tests/fake-supabase'
import { openWorkOrders } from '../../tests/fake-work-orders'
import { tableShown } from '../../tests/table-shown'

const master = { id: 'one', name: 'Nama contoh', archived_at: null }
type Masters = Parameters<typeof fakeMasters>[0]

function openMaster(table: Masters, path: string, row: Record<string, unknown>) {
  fakeMasters(table, [{ ...master, ...row }])
  openApp(path)
}

const lists: [string, () => unknown, Record<string, string>][] = [
  [
    'Bayar upah',
    () => openPayroll('/payroll'),
    {
      Pcs: '15',
      'Upah jahit (Rp)': '30.000',
      'Tambahan (Rp)': '3.000',
      'Potongan (Rp)': '1.000',
      'Kasbon baru (Rp)': '5.000',
      'Dibayar (Rp)': '37.000',
    },
  ],
  [
    'Kasbon',
    () => openPayroll('/cash-advances'),
    { Terakhir: '24 Des 2026', 'Sisa kasbon (Rp)': '25.000' },
  ],
  [
    'Bonus dan denda',
    () => openPayroll('/pay-adjustments'),
    {
      Alasan: 'Bonus rapi',
      Tanggal: '24 Des 2026',
      'Dicatat oleh': 'Rina',
      'Jumlah (Rp)': '+3.000',
    },
  ],
  [
    'Gaji staf',
    () => openSalaries('/salaries'),
    {
      'Gaji pokok (Rp)': '-',
      'Tunjangan (Rp)': '-',
      'Bonus (Rp)': '-',
      'Potongan (Rp)': '-',
      'Potong kasbon (Rp)': '-',
      'Diterima (Rp)': '-',
    },
  ],
  [
    'Kasbon staf',
    () => openSalaries('/staff-advances'),
    { Terakhir: '24 Des 2026', 'Sisa kasbon (Rp)': '200.000' },
  ],
  [
    'Bonus dan denda staf',
    () => openSalaries('/salary-adjustments'),
    {
      Alasan: 'Lembur',
      Tanggal: '24 Des 2026',
      'Dicatat oleh': 'Rina',
      'Jumlah (Rp)': '+100.000',
    },
  ],
  [
    'Kartu WO',
    () => openWorkOrders('/cutting/orders'),
    {
      'Tanggal WO': '24 Des 2026',
      'Tukang potong': 'Wawan',
      'Kode pola': 'POLA-7',
      Ukuran: 'Midi',
      'Dibanding sampel': 'Ada perubahan',
    },
  ],
  [
    'Kartu jahit',
    () => openSewing('/sewing-cards'),
    {
      Penjahit: 'Penjahit belum dicatat',
      'Tanggal diserahkan': '20 Des 2026',
      Pcs: '12',
      'Hari di penjahit': '5',
    },
  ],
  [
    'Serahkan ke penjahit',
    () => openSewing('/sewing'),
    {
      'Tanggal potong': '1 Des 2026',
      'Hasil potong': '40',
      'Belum jadi kartu': '19',
      'Di penjahit': '12',
      'Sudah setor': '9',
    },
  ],
  [
    'Keluar masuk stok',
    () => openStock('/stock/movements'),
    {
      Jenis: 'Stok awal',
      Lokasi: 'Gudang barang jadi',
      Tanggal: '25 Des 2026 14.20',
      'Dicatat oleh': 'Rina',
      'Warna dan ukuran': '1 · Hitam: Midi 5; 2 · Putih: Midi 3 · Jumbo 1',
      Pcs: '+9',
    },
  ],
  [
    'Stok awal',
    () => openStock('/stock/openings'),
    {
      Lokasi: 'Gudang barang jadi',
      Tanggal: '25 Des 2026 14.20',
      'Dicatat oleh': 'Rina',
      Pcs: '9',
    },
  ],
  [
    'Surat jalan',
    () => openDeliveries('/deliveries'),
    { Tanggal: '25 Des 2026 14.20', 'Dicatat oleh': 'Rina', Pcs: '8' },
  ],
  [
    'Pesanan',
    () => openOrders('/orders'),
    {
      'Tanggal pesanan': '25 Des 2026',
      Pcs: '6',
      'Total (Rp)': '570.000',
      'Belum dibayar (Rp)': '570.000',
    },
  ],
  [
    'Reseller',
    () => openOrders('/resellers'),
    { 'Nomor HP': '0812000', 'Belum dibayar (Rp)': '250.000' },
  ],
  [
    'Pembeli',
    () => openCustomers('/customers'),
    {
      'Nomor HP': '0812 0000 1111',
      'Terakhir belanja': '25 Des 2026',
      'Berapa kali belanja': '3',
      'Total belanja (Rp)': '750.000',
      'Belum dibayar (Rp)': '120.000',
    },
  ],
  [
    'Stok opname',
    () => openCounts('/stock/counts'),
    {
      Tanggal: '25 Des 2026 14.20',
      'Dicatat oleh': 'Rina',
      'Kode dihitung': '1',
      Selisih: '-',
    },
  ],
  [
    'Supplier',
    () => openMaster('suppliers', '/suppliers', { phone: '0812', debt: 1_440_000 }),
    { 'Nomor HP': '0812', 'Tempo (Rp)': '1.440.000' },
  ],
  [
    'Pekerja',
    () =>
      openMaster('workers', '/workers', {
        code: '29',
        phone: '0813',
        does_sewing: true,
        makes_samples: true,
      }),
    { Kode: '29', Pekerjaan: 'Jahit · Sampel', 'Nomor HP': '0813' },
  ],
  [
    'Akun kas',
    () =>
      openMaster('cash_accounts', '/settings/cash-accounts', {
        kind: 'cash_drawer',
        location_name: 'Toko 1',
        balance: 250_000,
      }),
    { Jenis: 'Laci kasir', Toko: 'Toko 1', 'Saldo (Rp)': '250.000' },
  ],
]

it.each(lists)('compares rows in a table: %s', async (name, open, shown) => {
  localStorage.setItem('maryam-list-view:rina', 'table')
  open()
  const { headings, rows } = await tableShown(name)
  const cells = rows[0]?.cells ?? []
  expect(
    Object.fromEntries(cells.map((cell, place) => [headings[place + 1], cell])),
  ).toEqual(shown)
})
