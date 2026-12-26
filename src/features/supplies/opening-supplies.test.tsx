import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { StaffRole } from '@/shared/current-staff'
import { today } from '@/shared/format'
import { choiceAnswers } from '../../../tests/fake-choices'
import { fakeMasters } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'

const known = [
  { id: 'white', name: 'Benang putih', code: 'BNG', unit: 'roll', archived_at: null },
  { id: 'zip', name: 'Resleting', code: null, unit: 'dozen', archived_at: null },
]

function open(role: StaffRole = 'admin') {
  const server = fakeMasters('supplies', known, { roles: [role] })
  Object.assign(server.state.answers, {
    ...choiceAnswers,
    'GET /rest/v1/supply_lots': () => [[{ supply_id: 'zip', purchases: {} }]],
    'POST /rest/v1/rpc/record_opening_supplies': () => ['SA-2612-0002'],
    'POST /rest/v1/rpc/get_purchase': () => [[]],
  })
  return { server, user: openApp('/supplies/openings/new') }
}

it('records the supplies already there with a price per unit', async () => {
  const { server, user } = open()
  await user.click(await screen.findByLabelText('Alat, baris 1'))
  await user.paste(
    'Alat\tSisa\tHarga\nbenang putih\t12,5\t8.000\nresleting\t3\t\nLabel\t2\t500',
  )
  expect(await screen.findByText(/^1 baris belum ada harganya/)).toBeVisible()
  expect(screen.getByText('Rp 100.000')).toBeVisible()
  const opened = within(await screen.findByRole('region', { name: 'Sudah pernah diisi' }))
  expect(opened.getByText('Resleting')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Daftarkan Label' }))
  const card = within(screen.getByRole('group', { name: 'Alat baru: Label' }))
  await user.selectOptions(card.getByLabelText('Jenis alat'), 'Benang')
  await user.selectOptions(card.getByLabelText('Satuan'), 'Pak')
  await user.type(screen.getByLabelText('Catatan (boleh kosong)'), 'Rak depan')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('record_opening_supplies')).toMatchObject({
      counted_on: today(),
      note: 'Rak depan',
      new_supplies: [{ name: 'Label', unit: 'pack' }],
      lines: [
        { supply_id: 'white', quantity: 12.5, unit_price: 8000 },
        { supply_id: 'zip', quantity: 3, unit_price: null },
        { quantity: 2, unit_price: 500 },
      ],
    }),
  )
  expect(user.history.location.pathname).toMatch(/^\/purchases\//)
})

it('is not for someone who may only read it', async () => {
  open('finance')
  expect(await screen.findByText(/^Belum ada izin/)).toBeVisible()
})
