import { screen, waitFor, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { fakeStaffScreen, sampleStaff, storeId } from '../../../tests/fake-staff'
import { openApp } from '../../../tests/fake-supabase'

const secret = 'gamis-biru-2026'
const press = (name: string) => screen.getByRole('button', { name })

async function fillLogin(user: UserEvent, username: string, password = secret) {
  await user.type(await screen.findByLabelText('Nama pengguna'), username)
  await user.type(screen.getByLabelText('Kata sandi sementara'), password)
}

it('lets an owner create an account', async () => {
  const server = fakeStaffScreen([sampleStaff()], [], true)
  const user = openApp('/staff')
  await user.click(await screen.findByRole('link', { name: 'Buat akun' }))
  await fillLogin(user, ' Budi ')
  await user.click(screen.getByRole('checkbox', { name: 'Kasir' }))
  await user.click(screen.getByRole('checkbox', { name: 'Toko 1' }))
  await user.click(screen.getByRole('checkbox', { name: 'Ubah harga' }))
  await user.click(press('Buat akun'))

  expect(await screen.findByText('Akun dibuat')).toBeVisible()
  expect(await screen.findByRole('heading', { name: 'budi' })).toBeVisible()
  expect(server.sent('/functions/v1/create-staff').at(-1)?.body).toEqual({
    username: 'budi',
    password: secret,
    brand_id: expect.any(String),
    roles: ['cashier'],
    location_ids: [storeId],
    permissions: ['edit_price'],
  })
  expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(secret)
})

it('explains what is missing before anything is sent', async () => {
  const server = fakeStaffScreen([], [], true)
  const user = openApp('/staff/new')
  await fillLogin(user, 'x', 'pendek')
  await user.click(press('Buat akun'))
  expect(await screen.findByLabelText('Nama pengguna')).toBeInvalid()
  expect(screen.getByLabelText('Kata sandi sementara')).toBeInvalid()

  await fillLogin(user, 'yz', '-sekali')
  await user.click(press('Buat akun'))
  expect(await screen.findByRole('alert')).toHaveTextContent('Pilih minimal satu peran.')
  expect(server.sent('/functions/v1/create-staff')).toEqual([])
})

it('asks for another username when it is taken', async () => {
  const server = fakeStaffScreen([], [], true)
  server.refusals.code = 'username_taken'
  const user = openApp('/staff/new')
  await fillLogin(user, 'budi')
  await user.click(screen.getByRole('checkbox', { name: 'Kasir' }))
  await user.click(press('Buat akun'))
  await waitFor(() => expect(screen.getByLabelText('Nama pengguna')).toBeInvalid())
  expect(screen.getByLabelText('Nama pengguna')).toHaveFocus()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(screen.getByRole('checkbox', { name: 'Kasir' })).toBeChecked()
})

it('keeps creating accounts and setting passwords away from admins', async () => {
  fakeStaffScreen([sampleStaff()])
  const user = openApp('/staff/new')
  expect(
    await screen.findByRole('heading', {
      name: 'Hanya owner yang bisa membuatkan akun.',
    }),
  ).toBeVisible()
  const main = within(screen.getByRole('main'))
  await user.click(main.getAllByRole('link', { name: 'Staf' }).at(-1) as HTMLElement)
  await user.click(await screen.findByRole('link', { name: /budi/ }))
  expect(await screen.findByRole('button', { name: 'Tutup akun' })).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Buat akun' })).not.toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: 'Ganti kata sandi' }),
  ).not.toBeInTheDocument()
})

it('lets the developer set a new password, and explains a refusal', async () => {
  const server = fakeStaffScreen([sampleStaff({ can_set_password: true })], [], true)
  server.refusals.code = 'weak_password'
  const user = openApp(`/staff/${sampleStaff().id}`)
  await user.click(await screen.findByRole('button', { name: 'Ganti kata sandi' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Ganti kata sandi' }))
  expect(sheet.getByText(/budi keluar dari semua perangkat/)).toBeVisible()
  await user.type(sheet.getByLabelText('Kata sandi baru'), 'maryam123')
  await user.click(sheet.getByRole('button', { name: 'Simpan' }))
  expect(await sheet.findByText(/mudah ditebak/)).toBeVisible()
  expect(server.sent('/functions/v1/set-staff-password')).toEqual([])
  await user.clear(sheet.getByLabelText('Kata sandi baru'))
  await user.type(sheet.getByLabelText('Kata sandi baru'), secret)
  await user.click(sheet.getByRole('button', { name: 'Simpan' }))
  expect(await sheet.findByRole('alert')).toHaveTextContent('mudah ditebak')

  delete server.refusals.code
  await user.click(sheet.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Kata sandi diganti')).toBeVisible()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(server.sent('/functions/v1/set-staff-password').at(-1)?.body).toEqual({
    staff_id: sampleStaff().id,
    password: secret,
  })
})

it('never offers an owner to set a password', async () => {
  fakeStaffScreen([sampleStaff()], [], true)
  openApp(`/staff/${sampleStaff().id}`)
  expect(await screen.findByRole('button', { name: 'Tutup akun' })).toBeVisible()
  expect(
    screen.queryByRole('button', { name: 'Ganti kata sandi' }),
  ).not.toBeInTheDocument()
})

it('shows an owner who the developer is, without a way to change it', async () => {
  const developer = sampleStaff({
    id: 'developer',
    is_owner: true,
    is_developer: true,
    roles: [],
    can_change_status: false,
    can_change_access: false,
  })
  fakeStaffScreen([developer], [], true)
  const user = openApp('/staff')
  const row = await screen.findByRole('row', { name: /Developer/ })
  expect(row).not.toHaveTextContent('Owner')
  await user.click(within(row).getByRole('link'))
  expect(
    await screen.findByText('Akses developer tidak bisa diubah dari aplikasi.'),
  ).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Simpan' })).not.toBeInTheDocument()
})

it('refuses an easy password for an account of someone else', async () => {
  const server = fakeStaffScreen([sampleStaff({ can_set_password: true })], [], true)
  const user = openApp('/staff/new')
  await fillLogin(user, 'budi.santoso', 'budisantoso')
  await user.click(screen.getByRole('checkbox', { name: 'Kasir' }))
  await user.click(press('Buat akun'))
  expect(await screen.findByText(/mudah ditebak/)).toBeVisible()
  expect(screen.getByLabelText('Kata sandi sementara')).toBeInvalid()
  expect(server.sent('/functions/v1/create-staff')).toEqual([])
})
