import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { openSewing } from '../../../tests/fake-sewing'

afterEach(() => vi.unstubAllGlobals())

const typeNumber = async (user: ReturnType<typeof openSewing>['user'], text: string) => {
  await user.type(await screen.findByLabelText('Nomor kartu'), text)
  await user.click(screen.getByRole('button', { name: 'Buka kartu' }))
}

it('takes a card back by its number and is ready for the next', async () => {
  const { server, user } = openSewing('/sewing/scan')
  expect(await screen.findByText(/Kamera tidak bisa dipakai di sini/)).toBeVisible()
  await typeNumber(user, 'kartu')
  expect(screen.getByLabelText('Nomor kartu')).toHaveAccessibleDescription(
    'Tulis angka belakangnya, misal 42, atau nomor lengkapnya, misal 2611-0042.',
  )
  await user.clear(screen.getByLabelText('Nomor kartu'))
  await typeNumber(user, 'kj 2612 0001')

  await user.click(await screen.findByRole('button', { name: 'Catat setor' }))
  expect(screen.getByLabelText('Penjahit')).toHaveAccessibleDescription(
    'Pilih penjahitnya dulu.',
  )
  await user.click(screen.getByLabelText('Penjahit'))
  await user.click(await screen.findByRole('button', { name: '29 · Sari' }))
  await user.click(screen.getByRole('checkbox', { name: 'Belum selesai semua' }))
  await user.type(screen.getByLabelText('Yang belum disetor'), 'Dua lengan')
  await user.click(screen.getByRole('button', { name: 'Catat setor' }))

  expect(await screen.findByText('Setoran dicatat')).toBeVisible()
  expect(server.lastBody('hand_in_sewing_card')).toMatchObject({
    sewing_card_id: 'first',
    worker_id: 'sari',
    sewing_workshop_id: null,
    is_incomplete: true,
    incomplete_note: 'Dua lengan',
  })
  expect(await screen.findByLabelText('Nomor kartu')).toHaveValue('')
})

it('says a card came back already, completes it and undoes it', async () => {
  const { server, user } = openSewing('/sewing/scan')
  server.state.answers['POST /rest/v1/rpc/hand_in_sewing_card']?.(
    { is_incomplete: true, incomplete_note: 'Dua lengan' } as never,
    new URLSearchParams(),
  )
  await typeNumber(user, '2612-0001')
  expect(await screen.findByText(/^Tanggal setor .*29 · Sari$/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Catat setor' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Tandai tuntas' }))
  expect(await screen.findByText('Kartu ditandai tuntas')).toBeVisible()
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Tandai tuntas' })).toBeNull(),
  )

  await user.click(screen.getByRole('button', { name: 'Batalkan setoran' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Batalkan setoran' }))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah scan')
  await user.click(sheet.getByRole('button', { name: 'Batalkan setoran' }))
  expect(await screen.findByRole('button', { name: 'Catat setor' })).toBeVisible()
  expect(server.lastBody('undo_sewing_card_hand_in')).toMatchObject({
    reason: 'Salah scan',
  })
})

it('says when a card does not exist', async () => {
  const { user } = openSewing('/sewing/scan')
  await typeNumber(user, '2612-9999')
  expect(await screen.findByText('Kartu 2612-9999 tidak ditemukan.')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Scan kartu lain' }))
  expect(await screen.findByLabelText('Nomor kartu')).toBeVisible()
})

it('reads the code through the camera', async () => {
  const stop = vi.fn()
  const texts = ['https://example.com', 'KJ-2612-0001']
  class FakeDetector {
    static getSupportedFormats = async () => ['qr_code']
    detect = async () => [{ rawValue: texts.length > 1 ? texts.shift() : texts[0] }]
  }
  vi.stubGlobal('BarcodeDetector', FakeDetector)
  vi.stubGlobal('navigator', {
    ...window.navigator,
    userAgent: window.navigator.userAgent,
    onLine: true,
    mediaDevices: { getUserMedia: async () => ({ getTracks: () => [{ stop }] }) },
  })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(4)

  const { user } = openSewing('/sewing/scan')
  expect(await screen.findByText('QR ini bukan kartu jahit.')).toBeVisible()
  expect(await screen.findByRole('region', { name: 'KJ-2612-0001' })).toBeVisible()
  expect(screen.getByLabelText('Kamera')).not.toBeVisible()
  expect(stop).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button', { name: 'Scan kartu lain' }))
  expect(await screen.findByLabelText('Kamera')).toBeVisible()
  user.history.push('/')
  await waitFor(() => expect(stop).toHaveBeenCalled())
})

it('keeps the sewer for the next cards', async () => {
  const { server, user } = openSewing('/sewing/scan')
  await user.click(await screen.findByLabelText('Penjahit yang setor'))
  await user.click(await screen.findByRole('button', { name: '29 · Sari' }))
  expect(await screen.findByText(/Dipakai untuk semua kartu berikutnya/)).toBeVisible()

  await typeNumber(user, '2612-0001')
  expect(await screen.findByLabelText('Penjahit')).toHaveTextContent('29 · Sari')
  await user.click(screen.getByRole('button', { name: 'Catat setor' }))
  expect(await screen.findByLabelText('Penjahit yang setor')).toHaveTextContent('Sari')
  expect(server.lastBody('hand_in_sewing_card')).toMatchObject({ worker_id: 'sari' })
})

it('inspects from the queue and goes on by itself', async () => {
  const { server, user } = openSewing('/')
  server.state.answers['POST /rest/v1/rpc/hand_in_sewing_card']?.(
    { is_incomplete: false, incomplete_note: '' } as never,
    new URLSearchParams(),
  )
  const waiting = {
    id: 'first',
    number: 'KJ-2612-0001',
    model_code: 'W-001-WLF',
    size_name: 'Midi',
    maker_code: '29',
    maker_name: 'Sari',
    handed_in_on: '2026-12-25',
    remaining: 12,
    is_in_repair: false,
  }
  server.state.answers['POST /rest/v1/rpc/list_cards_to_inspect'] = () => [[waiting]]
  user.history.push('/sewing/scan')
  const queue = within(await screen.findByRole('list', { name: 'Menunggu diperiksa' }))
  await user.click(queue.getByRole('button', { name: /W-001-WLF/ }))
  await user.click(await screen.findByRole('button', { name: 'Catat pemeriksaan' }))
  expect(await screen.findByLabelText('Nomor kartu')).toBeVisible()
  expect(server.sent('/rest/v1/rpc/record_inspection')).toHaveLength(1)
})

it('takes a card back from its own page', async () => {
  const { server, user } = openSewing('/sewing-cards/first')
  await user.click(await screen.findByRole('button', { name: 'Terima setoran' }))
  const form = within(screen.getByRole('region', { name: 'Terima setoran' }))
  await user.click(form.getByLabelText('Penjahit'))
  await user.click(await screen.findByRole('button', { name: '29 · Sari' }))
  await user.click(form.getByRole('button', { name: 'Catat setor' }))

  expect(await screen.findByText('Setoran dicatat')).toBeVisible()
  expect(server.lastBody('hand_in_sewing_card')).toMatchObject({
    sewing_card_id: 'first',
    worker_id: 'sari',
  })
  expect(screen.queryByRole('button', { name: 'Terima setoran' })).toBeNull()
})
