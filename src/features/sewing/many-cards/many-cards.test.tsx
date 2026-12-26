import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { modelsToCard } from '../../../../tests/fake-cards-to-make'
import { openSewing as open } from '../../../../tests/fake-sewing'

const save = () => screen.getByRole('button', { name: 'Simpan' })
const listed = () =>
  within(screen.getByRole('list', { name: 'Kode yang dibikinkan kartu' }))
    .getAllByRole('listitem')
    .map((line) => line.getAttribute('aria-label'))

it('makes the cards of every waiting code with one choice, one number and one save', async () => {
  const { server, user } = open('/')
  server.state.waiting = [{ kind: 'uncarded_cut', amount: 3 }]
  await user.click(await screen.findByRole('link', { name: '3 kode belum punya kartu' }))
  await user.selectOptions(
    await screen.findByLabelText('Tingkat upah semua'),
    'S (mudah)',
  )
  await user.type(screen.getByLabelText('Isi satu ikat'), '12')
  expect(listed()).toEqual(['W-001-WLF', 'W-002-WLF', 'W-004-WLF'])
  expect(screen.getByRole('listitem', { name: 'W-001-WLF' })).toHaveTextContent(
    '24 pcs, 3 kartu',
  )
  expect(screen.getByText('9 kartu')).toBeVisible()
  await user.click(save())
  expect(await screen.findByRole('button', { name: 'Cetak 1 kartu' })).toBeVisible()
  expect(server.lastBody('issue_cards_for_models')).toMatchObject({
    models: [
      {
        product_model_id: 'one',
        wage_level: 'easy',
        cards: [
          { size_id: 'midi', fabric_colorway_id: null, quantity: 12 },
          { size_id: 'midi', fabric_colorway_id: null, quantity: 7 },
          { size_id: 'jumbo', fabric_colorway_id: null, quantity: 5 },
        ],
      },
      { product_model_id: 'two', wage_level: 'hard' },
      { product_model_id: 'late', wage_level: 'easy' },
    ],
  })
  expect(server.lastBody('list_sewing_cards_to_print')).toEqual({
    only_card_batch_id: 'batch-1',
    only_unprinted: false,
  })
})

it('lets rows differ and leaves out what is empty', async () => {
  const { server, user } = open('/sewing/cards/new')
  await user.type(await screen.findByLabelText('Isi satu ikat W-001-WLF'), '10')
  await user.click(screen.getByRole('button', { name: 'Keluarkan W-004-WLF' }))
  await user.click(save())
  expect(await screen.findByText('Pilih tingkat upahnya di 1 kode.')).toBeVisible()
  expect(screen.getByLabelText('Tingkat upah W-001-WLF')).toBeInvalid()
  await user.selectOptions(screen.getByLabelText('Tingkat upah W-001-WLF'), 'M')
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('issue_cards_for_models')).toMatchObject({
      models: [{ product_model_id: 'one', wage_level: 'medium' }],
    }),
  )
})

it('needs at least one bundle size and a day after the cut', async () => {
  const { user } = open('/sewing/cards/new')
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi satu ikat minimal di satu kode.')).toBeVisible()
  await user.type(screen.getByLabelText('Isi satu ikat W-002-WLF'), '6')
  await user.clear(screen.getByLabelText('Tanggal diserahkan'))
  await user.type(screen.getByLabelText('Tanggal diserahkan'), '2026-11-30')
  await user.click(save())
  expect(
    await screen.findByText('Pilih tanggal antara hari potong dan hari ini.'),
  ).toBeVisible()
})

it('opens only the codes it is given, also the old ones, and can add others', async () => {
  const { user } = open('/sewing/cards/new?models=old,gone')
  await screen.findByLabelText('Isi satu ikat W-003-WLF')
  expect(listed()).toEqual(['W-003-WLF'])
  await user.click(
    screen.getByRole('button', { name: 'Tambah 3 kode yang belum punya kartu' }),
  )
  expect(listed()).toHaveLength(4)
  await user.click(screen.getByLabelText('Tambah kode lain'))
  await user.click(await screen.findByRole('button', { name: /W-001-WLF/ }))
  await user.click(screen.getByRole('button', { name: 'Selesai, 3 dipilih' }))
  expect(listed()).toEqual(['W-003-WLF', 'W-002-WLF', 'W-004-WLF'])
})

it('names the code that was refused and shows what is left now', async () => {
  const { server, user } = open('/sewing/cards/new')
  const { answers } = server.state
  answers['POST /rest/v1/rpc/issue_cards_for_models'] = () => {
    answers['POST /rest/v1/rpc/list_models_to_card'] = () => [modelsToCard().slice(2)]
    return [{ code: 'KJ006', message: 'too few', details: 'W-001-WLF' }, 400]
  }
  await user.selectOptions(
    await screen.findByLabelText('Tingkat upah semua'),
    'S (mudah)',
  )
  await user.type(screen.getByLabelText('Isi satu ikat'), '12')
  await user.click(save())
  expect(
    await screen.findByText(
      'W-001-WLF: Jumlah di kartu lebih banyak dari hasil potong yang tersisa. Belum ada yang tersimpan.',
    ),
  ).toBeVisible()
  await waitFor(() => expect(listed()).toEqual(['W-004-WLF']))
})

it('says so when nothing is left to card', async () => {
  const { server } = open('/')
  server.state.answers['POST /rest/v1/rpc/list_models_to_card'] = () => [[]]
  const [link] = await screen.findAllByRole('link', { name: 'Bikin kartu jahit' })
  link?.click()
  ;(await screen.findByRole('link', { name: 'Kartu banyak kode' })).click()
  expect(await screen.findByText('Semua potongan sudah jadi kartu.')).toBeVisible()
})

it('offers the button only to those who make cards', async () => {
  open('/sewing', 'finance')
  expect(await screen.findByRole('link', { name: /W-001-WLF/ })).toBeVisible()
  expect(
    screen.queryByRole('link', { name: 'Kartu banyak kode' }),
  ).not.toBeInTheDocument()
})
