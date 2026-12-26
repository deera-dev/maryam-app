import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { listedCard, openHandIns } from '../../../tests/fake-hand-ins'
import { openSewing } from '../../../tests/fake-sewing'

afterEach(() => vi.unstubAllGlobals())

it('completes a card on its page and undoes it', async () => {
  const { server, user } = openSewing('/')
  server.state.answers['POST /rest/v1/rpc/hand_in_sewing_card']?.(
    { is_incomplete: true, incomplete_note: 'Dua lengan' } as never,
    new URLSearchParams(),
  )
  user.history.push('/sewing-cards/first')
  await user.click(await screen.findByRole('button', { name: 'Tandai tuntas' }))
  expect(await screen.findByText('Kartu ditandai tuntas')).toBeVisible()
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Tandai tuntas' })).toBeNull(),
  )

  await user.click(screen.getByRole('button', { name: 'Batalkan setoran' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Batalkan setoran' }))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah scan')
  await user.click(sheet.getByRole('button', { name: 'Batalkan setoran' }))
  expect(await screen.findByRole('button', { name: 'Terima setoran' })).toBeVisible()
  expect(server.lastBody('undo_sewing_card_hand_in')).toMatchObject({
    reason: 'Salah scan',
  })
})

it('reads card after card through the camera', async () => {
  const stop = vi.fn()
  let texts: string[] = []
  let looks = 0
  class FakeDetector {
    static getSupportedFormats = async () => ['qr_code']
    detect = async () => {
      looks += 1
      return texts.length > 0 ? [{ rawValue: texts[looks % texts.length] }] : []
    }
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

  const { user } = openHandIns()
  expect(await screen.findByLabelText('Kamera')).toBeVisible()
  await screen.findByLabelText('Nomor kartu')
  texts = ['https://example.com']
  await waitFor(() =>
    expect(screen.getAllByText('QR ini bukan kartu jahit.')).toHaveLength(2),
  )
  texts = ['KJ-2612-0001', 'KJ-2612-0101']
  expect(await listedCard('0001')).toBeDefined()
  expect(await listedCard('0101')).toBeDefined()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(stop).not.toHaveBeenCalled()
  user.history.push('/')
  await waitFor(() => expect(stop).toHaveBeenCalled())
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
