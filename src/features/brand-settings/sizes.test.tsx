import { screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeMasters, namesShown } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'

const sizes = () => [
  { id: 's', name: 'S', archived_at: null },
  { id: 'm', name: 'M', archived_at: null },
  { id: 'l', name: 'L', archived_at: null },
]

it('moves a size up and keeps the new order', async () => {
  const server = fakeMasters('sizes', sizes())
  const user = openApp('/settings/sizes')
  await user.click(await screen.findByRole('link', { name: 'Atur urutan' }))
  await user.click(await screen.findByRole('button', { name: 'Naikkan L' }))
  await waitFor(() =>
    expect(server.lastBody('order_sizes')).toMatchObject({ size_ids: ['s', 'l', 'm'] }),
  )
  await waitFor(async () =>
    expect(await namesShown('Atur urutan')).toEqual(['S', 'L', 'M']),
  )
  expect(screen.getByRole('button', { name: 'Naikkan S' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Turunkan M' })).toBeDisabled()
})

it('puts the old order back when it could not be saved', async () => {
  const server = fakeMasters('sizes', sizes())
  server.refuseWith([{ code: '42501', message: 'no' }, 403])
  const user = openApp('/settings/sizes/order')
  await user.click(await screen.findByRole('button', { name: 'Turunkan S' }))
  expect(await screen.findByText(/Belum ada izin untuk ini/)).toBeVisible()
  await waitFor(async () =>
    expect(await namesShown('Atur urutan')).toEqual(['S', 'M', 'L']),
  )
})

it('adds a size', async () => {
  const server = fakeMasters('sizes', sizes())
  const user = openApp('/settings/sizes/new')
  await user.type(await screen.findByLabelText('Nama ukuran'), 'XL')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_size')).toMatchObject({
      name: 'XL',
      size_id: expect.any(String),
    }),
  )
  expect(await namesShown('Ukuran')).toEqual(['S', 'M', 'L'])
})

it('renames a size, and says why it cannot be restored', async () => {
  const server = fakeMasters('sizes', [{ id: 's', name: 'S', archived_at: 'x' }])
  const user = openApp('/settings/sizes/s')
  await user.type(await screen.findByLabelText('Nama ukuran'), ' lama')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_size')).toMatchObject({ size_id: 's', name: 'S lama' }),
  )
  server.refuseWith([{ code: '23505', message: 'duplicate' }, 409])
  await user.click(await screen.findByRole('button', { name: 'Pulihkan' }))
  expect(await screen.findByText(/sudah ada. Pakai nama lain/)).toBeVisible()
})
