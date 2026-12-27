import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openFinishing } from '../../../tests/fake-finishing'
import { namesShown } from '../../../tests/fake-masters'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

const fieldsOf = (task: string) => within(screen.getByRole('group', { name: task }))

it('shows how far each job of a model is', async () => {
  const { user } = openFinishing('/finishing')
  expect(await namesShown('Di finishing')).toEqual([
    'W-002-WLFMJF 256 Wolfis · 20 pcs di finishing',
  ])
  await user.click(screen.getByRole('link', { name: /W-002-WLF/ }))
  expect(await screen.findByText('5 dari 20')).toBeVisible()
  expect(
    screen.getByRole('progressbar', { name: 'Setrika sudah dikerjakan' }),
  ).toHaveValue(5)
  expect(screen.getByRole('list', { name: 'Sisa per warna' })).toHaveTextContent(
    '1 · Hitam12 pcsMidi 12',
  )
  await user.click(screen.getByRole('tab', { name: 'Hasil kerja' }))
  expect(await namesShown('Hasil kerja')).toEqual([
    expect.stringMatching(/^SetrikaRp\s2.500F1 · Ani · 5 pcs/),
  ])
  await user.click(screen.getByRole('tab', { name: 'Rusak' }))
  expect(await namesShown('Barang rusak')).toEqual([
    expect.stringMatching(/^1 · Hitam, Midi2 pcsJahitan lepas · KJ-2612-0001 · Budi/),
  ])
})

it('records everything one person did with one choice', async () => {
  const { server, state, user } = openFinishing('/finishing/work/new?model=first')
  state.tasks.push({ id: 'fold', name: 'Lipat', done: 0, rate: 200 })
  expect(await screen.findByText(/Upahnya belum diisi/)).toBeVisible()
  await user.selectOptions(screen.getByLabelText('Semua dikerjakan oleh'), 'ani')
  expect(fieldsOf('Setrika').getByLabelText('Pcs')).toHaveValue('15')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('record_finishing_work')).toMatchObject({
      product_model_id: 'first',
      lines: [
        { finishing_task_id: 'iron', worker_id: 'ani', quantity: 15 },
        { finishing_task_id: 'fold', worker_id: 'ani', quantity: 20 },
      ],
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toBe('/finishing/first'))
})

it('shares one job between two people and stops at what is left', async () => {
  const { server, user } = openFinishing('/finishing/work/new')
  await user.click(await screen.findByRole('button', { name: 'Kode model' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Pilih kode model' }))
  await user.click(await sheet.findByRole('button', { name: /W-002-WLF/ }))
  await screen.findByRole('group', { name: 'Setrika' })
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(
    await screen.findByText('Pilih pekerjanya minimal di satu pekerjaan.'),
  ).toBeVisible()
  await user.selectOptions(fieldsOf('Setrika').getByLabelText('Pekerja'), 'ani')
  await user.clear(fieldsOf('Setrika').getByLabelText('Pcs'))
  await user.click(screen.getByRole('button', { name: 'Bagi Setrika ke orang lain' }))
  const [first, second] = fieldsOf('Setrika').getAllByLabelText('Pcs')
  if (!first || !second) throw new Error('Two lines expected')
  await user.type(first, '10')
  const [, other] = fieldsOf('Setrika').getAllByLabelText('Pekerja')
  if (!other) throw new Error('A second person expected')
  await user.selectOptions(other, 'sari')
  expect(second).toHaveValue('5')
  await user.type(second, '0')
  expect(first).toHaveAccessibleDescription('Sisanya 0')
  expect(second).toHaveAccessibleDescription('Sisanya 5')
  await user.clear(second)
  await user.type(second, '9')
  expect(first).toHaveAccessibleDescription('Sisanya 6')
  expect(second).toHaveAccessibleDescription('Sisanya 5')
  await user.clear(second)
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(/perlu pekerja dan jumlahnya/)).toBeVisible()
  await user.type(second, '5')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('record_finishing_work')).toMatchObject({
      lines: [
        { finishing_task_id: 'iron', worker_id: 'ani', quantity: 10 },
        { finishing_task_id: 'iron', worker_id: 'sari', quantity: 5 },
      ],
    }),
  )
})

it('says where to add people when nobody does finishing', async () => {
  const { server } = openFinishing('/finishing/work/new?model=first')
  server.state.answers['POST /rest/v1/rpc/list_finishing_workers'] = () => [[]]
  expect(await screen.findByText(/Belum ada pekerja finishing/)).toBeVisible()
})

it('takes back work that was written down wrongly', async () => {
  const { server, user } = openFinishing('/finishing/work')
  await user.click(await screen.findByRole('button', { name: 'Batalkan' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Batalkan' }))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah orang')
  await user.click(sheet.getByRole('button', { name: 'Batalkan' }))
  expect(await screen.findByText('Alasan: Salah orang')).toBeVisible()
  expect(server.lastBody('void_finishing_work')).toEqual({
    finishing_work_log_id: 'work',
    reason: 'Salah orang',
  })
})

it('lets the wage staff read but not write', async () => {
  openFinishing('/finishing/work', 'sewing')
  expect(await screen.findByText(/F1 · Ani/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Batalkan' })).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Catat pekerjaan' })).not.toBeInTheDocument()
})

it('shows what each person has earned so far', async () => {
  const { server, user } = openFinishing('/finishing/workers')
  expect(await namesShown('Upah berjalan')).toEqual([
    expect.stringMatching(/^F1 · Ani5 pcs · 24 Des 2026Rp\s2.500$/),
    expect.stringMatching(/^F2 · SariBelum pernah dicatatRp\s0$/),
  ])
  await user.click(screen.getByRole('button', { name: /^Filter/ }))
  await user.click(await screen.findByLabelText('Ada yang belum dibayar'))
  await waitFor(() =>
    expect(server.lastBody('list_finishing_workers')).toMatchObject({
      only_unpaid: true,
    }),
  )
})
