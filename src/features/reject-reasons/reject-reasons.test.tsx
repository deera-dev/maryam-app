import { screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeMasters, namesShown } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'

const stain = {
  id: 'stain',
  name: 'Noda kain',
  is_sewing_fault: false,
  archived_at: null,
}

it('lists the reasons and adds one', async () => {
  const server = fakeMasters('reject_reasons', [stain])
  const user = openApp('/settings/reject-reasons')
  expect(await namesShown('Alasan reject')).toEqual(['Noda kainBukan salah jahit'])
  await user.click(screen.getByRole('link', { name: 'Tambah alasan' }))
  await user.type(await screen.findByLabelText('Alasan'), 'Jahitan miring')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_reject_reason')).toMatchObject({
      name: 'Jahitan miring',
      is_sewing_fault: true,
    }),
  )
})

it('opens a reason with its cause', async () => {
  fakeMasters('reject_reasons', [stain])
  openApp('/settings/reject-reasons/stain')
  expect(await screen.findByLabelText('Alasan')).toHaveValue('Noda kain')
  expect(screen.getByRole('radio', { name: 'Bukan salah jahit' })).toBeChecked()
})
