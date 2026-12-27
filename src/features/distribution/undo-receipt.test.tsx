import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openDeliveries } from '../../../tests/fake-deliveries'

it('counts goods again after a wrong receipt', async () => {
  const { server, user } = openDeliveries('/deliveries/delivery', 'admin', {
    status: 'difference',
    received: [3, 3],
  })
  await user.click(await screen.findByRole('button', { name: 'Batalkan penerimaan' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Batalkan penerimaan' }))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah hitung')
  await user.click(sheet.getByRole('button', { name: 'Batalkan penerimaan' }))
  expect(await screen.findByRole('link', { name: 'Terima kiriman' })).toBeVisible()
  expect(server.lastBody('undo_goods_receipt')).toEqual({
    delivery_note_id: 'delivery',
    reason: 'Salah hitung',
  })
})
