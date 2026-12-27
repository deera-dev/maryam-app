import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { namesShown } from '../../../tests/fake-masters'
import { modelToSew, openSewing as open } from '../../../tests/fake-sewing'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

const save = () => screen.getByRole('button', { name: 'Simpan' })

it('lists what waits for a card', async () => {
  const { server, user } = open('/')
  const [link] = await screen.findAllByRole('link', { name: 'Bikin kartu jahit' })
  if (link) await user.click(link)
  expect(await namesShown('Bikin kartu jahit')).toEqual([
    'W-001-WLF19 belum jadi kartu · 12 di penjahit · 9 sudah setor',
  ])
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Belum semua jadi kartu' }))
  await waitFor(() =>
    expect(server.lastBody('list_models_to_sew')).toMatchObject({ only_uncarded: true }),
  )
})

it('turns the bundles into cards and opens the print', async () => {
  const { server, user } = open('/sewing/one')
  await user.click(await screen.findByRole('link', { name: 'Bikin kartu' }))
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi minimal satu ikat.')).toBeVisible()
  await user.selectOptions(screen.getByLabelText('Tingkat upah model ini'), 'M (sedang)')
  expect(screen.queryByLabelText('Jumbo')).not.toBeInTheDocument()

  await user.type(screen.getByLabelText('Midi'), '12 9')
  expect(screen.getByLabelText('Midi')).toHaveAccessibleDescription(
    'Lebih 2 pcs dari hasil potong.',
  )
  await user.type(screen.getByLabelText('Midi'), '{Backspace}7')
  expect(screen.getByLabelText('Midi')).toHaveAccessibleDescription(
    '2 kartu, 19 pcs. Sisa 0 pcs.',
  )
  await user.click(save())
  expect(await screen.findByRole('article', { name: 'KJ-2612-0001' })).toHaveTextContent(
    'W-001-WLF',
  )
  expect(server.lastBody('issue_sewing_cards')).toMatchObject({
    product_model_id: 'one',
    wage_level: 'medium',
    cards: [
      { size_id: 'midi', fabric_colorway_id: null, quantity: 12 },
      { size_id: 'midi', fabric_colorway_id: null, quantity: 7 },
    ],
  })
  expect(server.lastBody('list_sewing_cards_to_print')).toMatchObject({
    only_product_model_id: 'one',
    only_unprinted: true,
  })
})

it('can keep the colors apart', async () => {
  const { server, user } = open('/sewing/one/new', 'sewing', {
    ...modelToSew(),
    wage_level: 'easy',
  })
  await user.selectOptions(
    await screen.findByLabelText('Warna di dalam ikat'),
    'Satu ikat satu warna',
  )
  expect(screen.queryByLabelText('Tingkat upah model ini')).not.toBeInTheDocument()
  await user.type(screen.getByLabelText('Midi · 2 · Putih'), '9')
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('issue_sewing_cards')).toMatchObject({
      wage_level: 'easy',
      cards: [{ size_id: 'midi', fabric_colorway_id: 'white', quantity: 9 }],
    }),
  )
})

it('says what to do when a level has no wage', async () => {
  const { server, user } = open('/sewing/one/new')
  server.state.answers['POST /rest/v1/rpc/issue_sewing_cards'] = () => [
    { code: 'KJ002', message: 'no rate' },
    400,
  ]
  await user.selectOptions(
    await screen.findByLabelText('Tingkat upah model ini'),
    'S (mudah)',
  )
  await user.type(screen.getByLabelText('Midi'), '5')
  await user.click(save())
  expect(await screen.findByText(/Minta admin mengisinya/)).toBeVisible()
})

it('gives a model its own wage', async () => {
  const { server, user } = open('/sewing/one', 'admin')
  await user.click(await screen.findByRole('tab', { name: 'Upah' }))
  await user.selectOptions(await screen.findByLabelText('Tingkat'), 'L (susah)')
  await user.type(screen.getByLabelText('Upah khusus per pcs (boleh kosong)'), '25000')
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('save_model_wage')).toMatchObject({
      level: 'hard',
      own_wage: 25_000,
      corrects_paid: false,
    }),
  )
  await user.click(await screen.findByLabelText(/Betulkan juga yang sudah dikunci/))
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('save_model_wage')).toMatchObject({ corrects_paid: true }),
  )
})

it('finds a card, notes who sews it and voids it', async () => {
  const { server, user } = open('/sewing-cards')
  await user.click(
    await screen.findByRole('link', { name: /KJ-2612-0001 · 12 pcs · Penjahit belum/ }),
  )
  expect(await screen.findByText('1 · Hitam 7, 2 · Putih 5')).toBeVisible()
  await user.click(screen.getByLabelText('Penjahit'))
  await user.click(await screen.findByRole('button', { name: /CMT 1 · Jahit Contoh/ }))
  await waitFor(() =>
    expect(server.lastBody('set_sewing_card_maker')).toEqual({
      sewing_card_id: 'first',
      worker_id: null,
      sewing_workshop_id: 'cmt',
    }),
  )
  expect(await screen.findByText('Penjahit disimpan')).toBeVisible()

  await user.click(screen.getByRole('button', { name: 'Batalkan kartu' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Batalkan kartu' }))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah hitung')
  await user.click(sheet.getByRole('button', { name: 'Batalkan kartu' }))
  expect(await screen.findByText(/Salah hitung/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Batalkan kartu' })).not.toBeInTheDocument()
})

it('prints a card and counts it', async () => {
  const print = vi.spyOn(window, 'print').mockImplementation(() => {})
  const { server, user } = open('/print/sewing-cards?card=first')
  await user.click(await screen.findByRole('button', { name: 'Cetak 1 kartu' }))
  expect(print).toHaveBeenCalled()
  expect(screen.getByRole('img', { name: 'QR KJ-2612-0001' })).toBeInTheDocument()
  await waitFor(() =>
    expect(server.lastBody('record_sewing_card_prints')).toEqual({
      sewing_card_ids: ['first'],
    }),
  )
})

it('lets finance look without changing anything', async () => {
  open('/sewing-cards/first', 'finance')
  expect(await screen.findByText('Rp 2.000')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Batalkan kartu' })).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Cetak kartu' })).not.toBeInTheDocument()
})

it('prints a production receipt per size, filled up with empty lines', async () => {
  const { user } = open('/sewing/one')
  await user.click(await screen.findByRole('link', { name: 'Cetak THP' }))
  const sheets = await screen.findAllByRole('article', { name: 'W-001-WLF Midi' })
  expect(sheets).toHaveLength(2)
  const [first, last] = sheets.map((sheet) => within(sheet).getAllByRole('row'))
  expect(first).toHaveLength(16)
  expect(first?.[1]).toHaveTextContent('1Sari291220 Des 202622 Des 202612111')
  expect(last).toHaveLength(17)
  expect(last?.at(-1)).toHaveTextContent('Total jumlah192Hasil produksi11')
})

it('splits every size with one number', async () => {
  const { server, user } = open('/sewing/one/new', 'sewing', {
    ...modelToSew(),
    wage_level: 'easy',
  })
  await user.type(await screen.findByLabelText('Isi satu ikat'), '8')
  expect(screen.getByLabelText('Midi')).toHaveValue('8 8 3')
  await user.selectOptions(
    screen.getByLabelText('Warna di dalam ikat'),
    'Satu ikat satu warna',
  )
  expect(screen.getByLabelText('Midi · 1 · Hitam')).toHaveValue('8 2')
  await user.clear(screen.getByLabelText('Midi · 1 · Hitam'))
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('issue_sewing_cards')).toMatchObject({
      cards: [
        { size_id: 'midi', fabric_colorway_id: 'white', quantity: 8 },
        { size_id: 'midi', fabric_colorway_id: 'white', quantity: 1 },
      ],
    }),
  )
})
