import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { today } from '@/shared/format'
import { watchDownloads } from '../../tests/downloaded-file'
import { priced } from '../../tests/fabric-price'
import { openCustomers } from '../../tests/fake-customers'
import { openFinance } from '../../tests/fake-finance'
import { fakeMasters } from '../../tests/fake-masters'
import { openOrders } from '../../tests/fake-orders'
import { openProducts } from '../../tests/fake-products'
import { openSewing } from '../../tests/fake-sewing'
import { openApp } from '../../tests/fake-supabase'

const master = { id: 'one', name: 'Nama contoh', archived_at: null }
type Masters = Parameters<typeof fakeMasters>[0]

function openMaster(
  table: Masters,
  path: string,
  row: Record<string, unknown> = {},
  answers: Record<string, () => unknown[]> = {},
) {
  const server = fakeMasters(table, [{ ...master, ...row }])
  Object.assign(server.state.answers, answers)
  return { server, user: openApp(path) }
}

const worker = {
  code: '29',
  phone: '0812000',
  does_sewing: true,
  does_finishing: false,
  makes_samples: true,
}
const account = {
  worker_id: 'one',
  provider: 'Bank Contoh',
  account_number: '000111',
  account_holder: 'Sari',
}
const fabric = {
  vendor_code: 'MJF 256',
  short_code: 'WLF',
  type_name: 'Polos',
  supplier_name: 'Toko Kain',
  unit: 'yard',
  remaining: 15.5,
  last_price: 20_000,
}

const files: [string, () => Pick<ReturnType<typeof openMaster>, 'user'>, string[]][] = [
  [
    'pekerja',
    () =>
      openMaster('workers', '/workers', worker, {
        'GET /rest/v1/worker_payment_accounts': () => [[account]],
        'POST /rest/v1/rpc/list_cash_advances': () => [
          [{ worker_id: 'one', balance: 25_000 }],
        ],
      }),
    [
      'Kode;Nama pekerja;Pekerjaan;Status;Nomor HP;Nama bank atau dompet;Nomor rekening;Atas nama;Sisa kasbon (Rp)',
      "29;Nama contoh;Jahit · Sampel;Dipakai;'0812000;Bank Contoh;'000111;Sari;25000",
    ],
  ],
  [
    'bahan',
    () =>
      openMaster('fabrics', '/fabrics', {
        ...fabric,
        colors: [
          { name: 'Hitam', remaining: 10.5, ...priced(20_000, 21_500) },
          { name: 'Putih', remaining: 5, ...priced(null) },
        ],
      }),
    [
      'Bahan;Singkatan;Jenis bahan;Supplier;Warna;Sisa;Satuan;Harga terendah (Rp);Harga tertinggi (Rp);Harga terakhir (Rp);Status',
      'MJF 256 Nama contoh;WLF;Polos;Toko Kain;Hitam;10,5;Yard;20000;21500;20000;Dipakai',
      'MJF 256 Nama contoh;WLF;Polos;Toko Kain;Putih;5;Yard;;;20000;Dipakai',
    ],
  ],
  [
    'tukang-potong',
    () => openMaster('cutters', '/settings/cutters', { initials: 'W' }),
    ['Inisial;Nama tukang potong;Status', 'W;Nama contoh;Dipakai'],
  ],
  [
    'tempat-jahit-luar',
    () =>
      openMaster('sewing_workshops', '/settings/workshops', {
        code: 'CMT 1',
        phone: null,
      }),
    ['Kode;Nama tempat jahit;Nomor HP;Status', 'CMT 1;Nama contoh;;Dipakai'],
  ],
  [
    'ukuran',
    () => openMaster('sizes', '/settings/sizes'),
    ['Nama ukuran;Status', 'Nama contoh;Dipakai'],
  ],
  [
    'pesanan',
    () => openOrders('/orders'),
    [
      'Nomor pesanan;Tanggal pesanan;Jenis pesanan;Nama pembeli;Wilayah;Status;Pembayaran;Pcs;Total (Rp);Belum dibayar (Rp)',
      'PS-2612-0001;2026-12-25;Reseller;Bu Dewi;Contoh Timur;Baru;Belum bayar;6;570000;570000',
    ],
  ],
  [
    'reseller',
    () => openOrders('/resellers'),
    [
      'Nama reseller;Wilayah;Nomor HP;Status;Belum dibayar (Rp)',
      "Bu Dewi;Contoh Timur;'0812000;Dipakai;250000",
    ],
  ],
  [
    'pembeli',
    () => openCustomers('/customers'),
    [
      'Nama pembeli;Nomor HP;Alamat;Belanja lewat;Wilayah;Status;Berapa kali belanja;Terakhir belanja;Total belanja (Rp);Belum dibayar (Rp)',
      "Bu Ani;'0812 0000 1111;Jalan Contoh 7;Online, Toko;;Dipakai;3;2026-12-25;750000;120000",
      "Bu Dewi;'0812000;Jalan Contoh 7;Reseller;Contoh Timur;Dipakai;3;2026-12-25;750000;120000",
    ],
  ],
]

it.each(files)('downloads the list %s', async (name, open, lines) => {
  const downloads = watchDownloads()
  const { user } = open()
  await user.click(await screen.findByRole('button', { name: 'Unduh' }))
  await expect.poll(() => downloads.files.length).toBe(1)
  expect(downloads.files[0]?.name).toBe(`${name}-${today()}.csv`)
  expect(await downloads.lines()).toEqual(lines)
})

it('downloads the money with in and out apart', async () => {
  const downloads = watchDownloads()
  const { user } = openFinance('/finance')
  await user.click(await screen.findByRole('button', { name: 'Unduh' }))
  await expect.poll(() => downloads.files.length).toBe(1)
  expect(downloads.files[0]?.name).toBe(`uang masuk keluar-${today()}.csv`)
  expect((await downloads.lines()).slice(0, 2)).toEqual([
    'Tanggal;Nomor;Kategori;Keterangan;Akun;Masuk (Rp);Keluar (Rp);Saldo akun (Rp);Dicatat oleh',
    '2026-12-24;BL-2612-0001;Belanja bahan;Toko Kain;Rekening contoh;;300000;700000;Rina',
  ])
})

it('gives every size and place of the products its own column', async () => {
  const downloads = watchDownloads()
  const { user } = openProducts('/products')
  await user.click(await screen.findByRole('button', { name: 'Unduh' }))
  await expect.poll(() => downloads.files.length).toBe(1)
  expect((await downloads.lines()).slice(0, 3)).toEqual([
    'Kode model;Periode;Nama bahan;Tanggal potong;Hasil potong;Status;Harga Midi (Rp);Harga Jumbo (Rp);Sisa stok (pcs);Stok di Gudang barang jadi (pcs);Stok di Toko 1 (pcs)',
    'W-002-WLF;;MJF 256 Wolfis;2026-12-20;1200;Dipakai;250000;275000;9;7;2',
    'W-002-WLF;25;MJF 256 Wolfis;2026-12-20;1200;Dipakai;;;;;',
  ])
})

it('downloads the sewing cards of the chosen filters', async () => {
  const downloads = watchDownloads()
  const { server, user } = openSewing('/sewing-cards?q=midi')
  await user.click(await screen.findByRole('button', { name: 'Unduh' }))
  await expect.poll(() => downloads.files.length).toBe(1)
  expect(server.lastBody('list_sewing_cards')).toMatchObject({
    search: 'midi',
    page_size: 100,
  })
  const [headings, card] = await downloads.lines()
  expect(headings).toContain(';Warna;Ukuran;')
  expect(card).toMatch(/;Di penjahit;2026-12-20;;;/)
  expect(card).toContain(';1 · Hitam (7), 2 · Putih (5);Midi;')
})

it('says so when the download fails', async () => {
  const downloads = watchDownloads()
  const { server, user } = openMaster('workers', '/workers', worker)
  server.state.answers['GET /rest/v1/worker_payment_accounts'] = () => [
    { code: 'XX000', message: 'broken' },
    500,
  ]
  await user.click(await screen.findByRole('button', { name: 'Unduh' }))
  expect(await screen.findByText('Ada yang tidak beres. Coba lagi.')).toBeVisible()
  expect(downloads.files).toHaveLength(0)
})
