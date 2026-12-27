import { existsSync } from 'node:fs'
import { expect, it } from 'vitest'
import { messages } from '@/shared/messages'
import { sampleBrand } from '../../../tests/fake-supabase'
import { allFeatures } from '../search/features'
import { dailyTopics, dailyTopicsOf, type GuideRole } from './daily-topics'
import { allGuides, brandAs, dailyGuides, openGuides } from './guides'

const roles = Object.keys(dailyTopics) as GuideRole[]
const forbidden =
  /berhasil|mohon maaf|silakan|kasir offline|!|—|\p{Extended_Pictographic}/iu

function textsIn(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (value === null || typeof value !== 'object') return []
  return Object.values(value).flatMap(textsIn)
}

const labels = new Set(
  textsIn(messages).flatMap((text) => [
    text,
    text
      .replaceAll(/\{\w+\}/g, '')
      .replaceAll(/\s+/g, ' ')
      .trim(),
  ]),
)

const guideTexts = allGuides.flatMap(({ id, title, steps, questions }) =>
  [title, ...steps, ...questions.flat()].map((text) => ({ id, text })),
)

it('names buttons and pages exactly as the screens do', () => {
  const unknown = guideTexts.flatMap(({ id, text }) =>
    [...text.matchAll(/\*\*(.+?)\*\*/g)]
      .map(([, label = '']) => label)
      .filter((label) => !labels.has(label))
      .map((label) => `${id}: ${label}`),
  )
  expect(unknown).toEqual([])
})

it('keeps to the tone of the app', () => {
  expect(guideTexts.filter(({ text }) => forbidden.test(text))).toEqual([])
})

it('explains every page and action of the app', () => {
  const explained = new Set(
    allGuides.flatMap(({ features }) => features.map(({ id }) => id)),
  )
  const missing = allFeatures
    .map(({ id }) => id)
    .filter((id) => !explained.has(id) && !['guide', 'doubleco', 'settings'].includes(id))
  expect(missing).toEqual([])
})

it('shows a picture, short steps, and an answer to at least one question', () => {
  const missing = allGuides.filter(
    ({ id }) => !existsSync(`src/app/guide/pictures/${id}.webp`),
  )
  expect(missing.map(({ id }) => id)).toEqual([])
  for (const { steps, questions } of allGuides) {
    expect(steps.length).toBeGreaterThanOrEqual(3)
    expect(steps.length).toBeLessThanOrEqual(6)
    expect(questions.length).toBeGreaterThanOrEqual(1)
  }
})

it.each(roles)('gives %s three to five daily tasks that they may open', (role) => {
  const brand = brandAs(sampleBrand({ permissions: [] }), role)
  const daily = dailyGuides({ ...brand, permissions: [] })
  expect(daily.map(({ id }) => id)).toEqual(dailyTopics[role])
  expect(daily.length).toBeGreaterThanOrEqual(3)
  expect(daily.length).toBeLessThanOrEqual(5)
})

it('mixes the daily tasks of someone with two roles, five at most', () => {
  const brand = sampleBrand({ roles: ['cutting', 'finishing'] })
  expect(dailyTopicsOf(brand)).toEqual([
    'workOrders',
    'finishingWork',
    'recordCutting',
    'finishingDefects',
    'fillSpreads',
  ])
  expect(dailyTopicsOf(sampleBrand({ roles: [] }))).toEqual([])
})

it('offers only the tasks of a role', () => {
  const cashier = openGuides(sampleBrand({ roles: ['cashier'] })).map(({ id }) => id)
  expect(cashier).toContain('closeDrawer')
  expect(cashier).not.toContain('payWages')
  expect(cashier).not.toContain('approveStaff')
})

it.each([
  ['receiveFinished', /ganti angkanya, lalu tekan/, /alasan/],
  ['newOrder', /\*\*Jual per seri\*\*/, /Satu tekan/],
  ['newOrder', /Tekan \*\*Ubah harga\*\*/, /Pilih satuan, lalu ganti/],
  ['orderReturns', /tekan \*\*Retur barang\*\*/, /\*\*Retur\*\*/],
  ['receiveFabric', /\*\*Daftarkan\*\* di bawah tabel/, /di baris itu/],
  ['buySupply', /\*\*Daftarkan\*\* di bawah tabel/, /di baris itu/],
  ['openingStock', /\*\*Daftarkan\*\* di bawah tabel/, /di baris itu/],
  ['suppliers', /Tekan \*\*Tambah supplier\*\* di bawah pilihan/, /Tambahkan langsung/],
])('tells in %s what the screen really shows', (topic, shown, gone) => {
  const texts = guideTexts.flatMap(({ id, text }) => (id === topic ? [text] : []))
  expect(texts.join(' ')).toMatch(shown)
  expect(texts.join(' ')).not.toMatch(gone)
})
