import { createMemoryHistory } from '@tanstack/react-router'
import { expect, it } from 'vitest'
import { sampleBrand } from '../../../tests/fake-supabase'
import { createAppRouter } from '../router'
import { allFeatures, openFeatures } from './features'
import { findFeatures } from './find-features'

const owner = sampleBrand({ is_owner: true, roles: [] })

function first(text: string, brand = owner) {
  return findFeatures(openFeatures(brand, false), text)[0]?.name
}

it.each([
  ['terima bahan', 'Terima bahan'],
  ['kain datang', 'Terima bahan'],
  ['hutang', 'Kasbon'],
  ['gajian', 'Bayar upah'],
  ['bayar gaji', 'Bayar upah'],
  ['THR', 'Bonus dan denda'],
  ['stok opname', 'Stok opname'],
  ['hitung stok', 'Stok opname'],
  ['scan qr', 'Terima setoran'],
  ['mau bikin surat jalan', 'Surat jalan'],
  ['kancing', 'Alat'],
  ['tarif', 'Upah jahit'],
  ['hpp', 'HPP'],
  ['modal', 'HPP'],
  ['ganti password', 'Ganti kata sandi'],
  ['mode gelap', 'Tampilan'],
  ['logout', 'Keluar'],
  ['kain baru', 'Tambah bahan'],
])('finds "%s" as %s', (text, name) => {
  expect(first(text)).toBe(name)
})

it.each([
  ['kasbn', 'Kasbon'],
  ['suplayer', 'Supplier'],
  ['pengatran', 'Pengaturan'],
])('forgives the typing mistake "%s"', (text, name) => {
  expect(first(text)).toBe(name)
})

it.each([
  ['Serahkan ke penjahit', 'Bikin kartu jahit'],
  ['Serah ke gudang', 'Serahan ke gudang'],
  ['Serahan finishing', 'Serahan ke gudang'],
  ['Serahkan barang', 'Serahkan ke gudang'],
  ['Potongan barang rusak', 'Potong upah'],
  ['Potong', 'Catat potong'],
  ['buku kas', 'Uang masuk keluar'],
])('still finds the old name "%s"', (text, name) => {
  expect(first(text)).toBe(name)
})

it('offers the cash book to whoever types its old name', () => {
  const found = findFeatures(openFeatures(owner, false), 'kas').map(({ name }) => name)
  expect(found.slice(0, 4)).toContain('Uang masuk keluar')
})

it('finds nothing for a code, or for signs alone', () => {
  expect(first('W-002-VCS')).toBeUndefined()
  expect(first(' - ')).toBeUndefined()
})

it('offers only what someone may open', () => {
  const cashier = sampleBrand({ roles: ['cashier'] })
  expect(first('kasbon', cashier)).toBeUndefined()
  expect(first('kirim barang', cashier)).toBe('Kirim barang')
  expect(first('buat akun', sampleBrand({ roles: ['admin'] }))).not.toBe('Buat akun')
  expect(openFeatures(owner, false).map(({ id }) => id)).not.toContain('doubleco')
  expect(openFeatures(owner, true).map(({ id }) => id)).toContain('doubleco')
})

const reachedElsewhere = [
  /\$/,
  /^\/(search|menu|history|models|stock|sign-in|sign-up|forgot-password)?$/,
  /^\/settings\/.+\/(new|order)$/,
  /^\/stock\/(counts\/models|past-models)\/new$/,
  /^\/print\/(sewing-cards|guide)$/,
  /^\/(deliveries|finishing\/batches)\/waiting$/,
]

it('knows every page of the app', () => {
  const router = createAppRouter(createMemoryHistory())
  const known = new Set<string | undefined>(allFeatures.map(({ to }) => to))
  const missing = Object.keys(router.routesByPath).filter(
    (path) => !known.has(path) && !reachedElsewhere.some((rule) => rule.test(path)),
  )
  expect(missing).toEqual([])
})
