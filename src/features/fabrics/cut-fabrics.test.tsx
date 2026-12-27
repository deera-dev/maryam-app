import { screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openFabrics } from '../../../tests/fake-fabrics'

const cut = (changes: Record<string, unknown> = {}) => ({
  id: 'first',
  code: 'W-001-WLF',
  period_label: null,
  cut_on: '2026-12-20',
  cutter_name: 'Wawan',
  fabric_name: 'Wolfis',
  main_fabric_id: 'wolfis',
  combination_ids: [],
  pieces: 16,
  is_handed_over: false,
  ...changes,
})

function openCuts(cuts = [cut(), cut({ id: 'second', code: 'W-002-WLF', pieces: 12 })]) {
  const opened = openFabrics('/fabrics/cuts')
  Object.assign(opened.server.state.answers, {
    'POST /rest/v1/rpc/list_unfilled_cuts': () => [
      {
        cuts,
        stock: [
          { colorway_id: 'w1', remaining: 18 },
          { colorway_id: 'w2', remaining: 12.5 },
        ],
      },
    ],
    'POST /rest/v1/rpc/record_cut_fabrics': () => [1],
  })
  return opened
}

const save = () => screen.getByRole('button', { name: 'Simpan' })

function focusSettled() {
  return new Promise((resolve) => {
    setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
}

it('lists every waiting cut with the colors in stock, and saves the filled ones', async () => {
  const { server, user } = openCuts()
  expect(await screen.findByLabelText('Kode model, baris 1')).toHaveValue('W-001-WLF')
  expect(screen.getByLabelText('Warna, baris 1')).toHaveValue('1 · Hitam')
  expect(screen.getByLabelText('Warna, baris 2')).toHaveValue('2 · Putih')
  expect(screen.getByLabelText('Kode model, baris 3')).toHaveValue('W-002-WLF')
  expect(screen.getByLabelText('Terpakai, baris 2')).toHaveAttribute(
    'placeholder',
    'sisa 12,5',
  )
  expect(screen.getByLabelText('Hasil potong, baris 1')).toHaveAttribute(
    'placeholder',
    'dari 16',
  )
  await user.click(save())
  expect(await screen.findByText('Isi dulu kain untuk satu kode.')).toBeVisible()

  await user.type(screen.getByLabelText('Terpakai, baris 1'), '14,5')
  expect(screen.getByText('1 kode diisi')).toBeVisible()
  expect(screen.getByText(/1 kode belum diisi/)).toBeVisible()
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('record_cut_fabrics')).toMatchObject({
      cuts: [
        {
          product_model_id: 'first',
          usages: [{ colorway_id: 'w1', unit: 'yard', quantity: 14.5 }],
          pieces: [{ colorway_id: 'w1', quantity: 16 }],
        },
      ],
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toBe('/fabrics'))
})

it('asks for the pieces of every color, adding up to the cut', async () => {
  const { server, user } = openCuts([cut()])
  await user.type(await screen.findByLabelText('Terpakai, baris 1'), '10')
  await user.type(screen.getByLabelText('Terpakai, baris 2'), '5')
  await user.click(save())
  expect(await screen.findAllByText('Isi hasil potong warna ini.')).toHaveLength(2)

  await user.type(screen.getByLabelText('Hasil potong, baris 1'), '10')
  await user.type(screen.getByLabelText('Hasil potong, baris 2'), '5')
  expect(
    screen.getAllByText('Jumlahnya 15, hasil potongnya 16. Samakan dulu.'),
  ).toHaveLength(2)
  await user.type(screen.getByLabelText('Hasil potong, baris 1'), '{Backspace}1')
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('record_cut_fabrics')).toMatchObject({
      cuts: [
        {
          pieces: [
            { colorway_id: 'w1', quantity: 11 },
            { colorway_id: 'w2', quantity: 5 },
          ],
        },
      ],
    }),
  )
})

it('marks more fabric than there is, over all codes together', async () => {
  const { user } = openCuts()
  await user.type(await screen.findByLabelText('Terpakai, baris 1'), '10')
  await user.type(screen.getByLabelText('Terpakai, baris 3'), '9')
  expect(screen.getByText(/^Sisanya 18 yard/)).toBeVisible()
})

it('does not ask for pieces once they were handed over', async () => {
  const { server, user } = openCuts([cut({ is_handed_over: true })])
  await user.type(await screen.findByLabelText('Terpakai, baris 1'), '10')
  await user.type(screen.getByLabelText('Terpakai, baris 2'), '5')
  const pieces = screen.getByLabelText('Hasil potong, baris 1')
  expect(pieces).toBeDisabled()
  expect(pieces).toHaveAccessibleDescription('Barangnya sudah diserahkan.')
  expect(screen.getByText(/^Hasil potong yang tertutup tidak bisa diisi/)).toBeVisible()
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('record_cut_fabrics')).toMatchObject({
      cuts: [{ pieces: [] }],
    }),
  )
})

it('reminds the warehouse to fill in the fabric before the goods are handed over', async () => {
  openCuts()
  expect(
    await screen.findByText(/^Isi kainnya sebelum barangnya diserahkan/),
  ).toBeVisible()
  expect(screen.getByLabelText('Hasil potong, baris 1')).toBeEnabled()
  expect(screen.queryByText(/sudah diserahkan/)).not.toBeInTheDocument()
})

it('brings a removed code back, and says when nothing waits', async () => {
  const { user } = openCuts([cut()])
  await user.click(await screen.findByRole('button', { name: 'Hapus baris 2' }))
  await user.click(screen.getByRole('button', { name: 'Hapus baris 1' }))
  await user.click(screen.getByRole('button', { name: 'Tambah 1 kode yang menunggu' }))
  expect(screen.getByLabelText('Warna, baris 2')).toHaveValue('2 · Putih')
})

it('says when nothing waits', async () => {
  openCuts([])
  expect(await screen.findByText(/^Semua potongan sudah diisi kainnya/)).toBeVisible()
})

it('takes what the cutting book says, for the garments it says', async () => {
  const { server, user } = openCuts()
  await user.type(await screen.findByLabelText('Terpakai, baris 1'), '350')
  await user.type(screen.getByLabelText('Satuan, baris 1'), 'cm{Enter}')
  expect(screen.getByLabelText('Satuan, baris 1')).toHaveAccessibleDescription(
    '= 3,83 yard',
  )
  await user.type(screen.getByLabelText('Untuk berapa baju, baris 1'), '4')
  expect(screen.getByLabelText('Satuan, baris 1')).toHaveAccessibleDescription(
    '= 15,31 yard untuk 16 baju',
  )
  await user.type(screen.getByLabelText('Satuan, baris 1'), '{Backspace}{Backspace}m')
  await user.click(save())
  expect(await screen.findByText(/^Sisanya 18 yard/)).toBeVisible()
  await waitFor(() => expect(screen.getByLabelText('Terpakai, baris 1')).toHaveFocus())
  await focusSettled()
  await user.type(screen.getByLabelText('Satuan, baris 1'), '{Backspace}senti')
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('record_cut_fabrics')).toMatchObject({
      cuts: [
        {
          usages: [{ colorway_id: 'w1', unit: 'centimeter', quantity: 1400 }],
          pieces: [{ colorway_id: 'w1', quantity: 16 }],
        },
      ],
    }),
  )
})
