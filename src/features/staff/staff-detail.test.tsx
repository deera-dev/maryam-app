import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeStaffScreen, sampleStaff, storeId } from '../../../tests/fake-staff'
import { openApp } from '../../../tests/fake-supabase'

const box = (name: string) => screen.getByRole('checkbox', { name })
const press = (name: string) => screen.getByRole('button', { name })

it('lets an owner approve new staff with their roles and store', async () => {
  const server = fakeStaffScreen([
    sampleStaff({
      id: 'newcomer',
      status: 'pending',
      roles: [],
      can_give_permissions: true,
    }),
  ])
  const user = openApp('/staff/newcomer')
  await screen.findByRole('heading', { name: 'budi' })
  await user.click(box('Kasir'))
  await user.click(box('Finishing'))
  await user.click(box('Toko 1'))
  await user.click(box('Finishing'))
  await user.click(press('Setujui'))
  expect(await screen.findByText('Disetujui')).toBeVisible()
  expect(await screen.findByRole('button', { name: 'Simpan' })).toBeVisible()
  expect(screen.getByText('Aktif')).toBeVisible()
  expect(server.lastBody('approve_staff')).toMatchObject({
    staff_id: 'newcomer',
    roles: ['cashier'],
    location_ids: [storeId],
    permissions: [],
  })
})

it('shows an admin who is waiting, and leaves the decision to the owner', async () => {
  fakeStaffScreen([
    sampleStaff({
      id: 'newcomer',
      status: 'pending',
      roles: [],
      can_change_access: false,
      can_change_status: false,
    }),
  ])
  openApp('/staff/newcomer')
  expect(await screen.findByText('Menunggu disetujui owner.')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Setujui' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Tolak' })).not.toBeInTheDocument()
  expect(box('Kasir')).toBeDisabled()
})

it('lets an admin change roles but not special permissions', async () => {
  const server = fakeStaffScreen([sampleStaff()])
  const user = openApp(`/staff/${sampleStaff().id}`)
  await user.click(await screen.findByRole('checkbox', { name: 'Finishing' }))
  expect(box('Lihat gaji')).toBeDisabled()
  expect(screen.getByText('Hanya owner yang bisa mengubah izin khusus.')).toBeVisible()
  await user.click(press('Simpan'))
  expect(await screen.findByText('Tersimpan')).toBeVisible()
  expect(server.lastBody('set_staff_access')).not.toHaveProperty('permissions')
})

it('explains a refusal and keeps what was chosen', async () => {
  const server = fakeStaffScreen([
    sampleStaff({ id: 'newcomer', status: 'pending', roles: [] }),
  ])
  server.refusals.code = 'SF001'
  const user = openApp('/staff/newcomer')
  await user.click(await screen.findByRole('checkbox', { name: 'Toko 1' }))
  await user.click(press('Setujui'))
  expect(await screen.findByRole('alert')).toHaveTextContent('Pilih minimal satu peran.')
  expect(box('Toko 1')).toBeChecked()
})

it('shows the newest state when someone else was faster', async () => {
  const people = [sampleStaff({ id: 'newcomer', status: 'pending', roles: [] })]
  const server = fakeStaffScreen(people)
  const user = openApp('/staff/newcomer')
  await user.click(await screen.findByRole('checkbox', { name: 'Kasir' }))
  server.refusals.code = 'SF002'
  Object.assign(people[0] ?? {}, { status: 'active', roles: ['finance'] })
  await user.click(press('Setujui'))
  expect(await screen.findByText(/baru diubah orang lain/)).toBeVisible()
  await waitFor(() => expect(box('Keuangan')).toBeChecked())
  expect(box('Kasir')).not.toBeChecked()
})

it('lets an owner give special permissions', async () => {
  const server = fakeStaffScreen([sampleStaff({ can_give_permissions: true })])
  const user = openApp(`/staff/${sampleStaff().id}`)
  await user.click(await screen.findByRole('checkbox', { name: 'Ubah harga' }))
  await user.click(press('Simpan'))
  expect(await screen.findByText('Tersimpan')).toBeVisible()
  expect(server.lastBody('set_staff_access')).toMatchObject({
    roles: ['cashier'],
    permissions: ['edit_price'],
  })
})

it('leaves giving the admin and finance roles to the owner', async () => {
  const finance = sampleStaff({ roles: ['cashier', 'finance'] })
  const server = fakeStaffScreen([finance])
  const user = openApp(`/staff/${finance.id}`)
  expect(await screen.findByRole('checkbox', { name: 'Admin' })).toBeDisabled()
  expect(
    screen.getByText('Peran admin dan keuangan hanya bisa diberikan owner.'),
  ).toBeVisible()
  await user.click(box('Keuangan'))
  await user.click(press('Simpan'))
  expect(await screen.findByText('Tersimpan')).toBeVisible()
  expect(server.lastBody('set_staff_access')).toMatchObject({ roles: ['cashier'] })
  expect(screen.queryByRole('button', { name: 'Batalkan' })).not.toBeInTheDocument()
  await waitFor(() => expect(box('Keuangan')).toBeDisabled())
})

it('undoes a saved change', async () => {
  const server = fakeStaffScreen([sampleStaff()], [], true)
  const user = openApp(`/staff/${sampleStaff().id}`)
  await user.click(await screen.findByRole('checkbox', { name: 'Keuangan' }))
  await user.click(press('Simpan'))
  await user.click(await screen.findByRole('button', { name: 'Batalkan' }))
  await waitFor(() =>
    expect(server.lastBody('set_staff_access')).toMatchObject({ roles: ['cashier'] }),
  )
  await waitFor(() => expect(box('Keuangan')).not.toBeChecked())
})

it('closes an account after asking, and opens it again', async () => {
  const server = fakeStaffScreen([sampleStaff()], [], true)
  const user = openApp(`/staff/${sampleStaff().id}`)
  await user.click(await screen.findByRole('button', { name: 'Tutup akun' }))
  const sheet = await screen.findByRole('dialog', { name: 'Tutup akun' })
  expect(within(sheet).getByText(/budi tidak bisa memakai aplikasi lagi/)).toBeVisible()
  await user.type(within(sheet).getByLabelText('Alasan (boleh kosong)'), 'Pindah kota')
  await user.click(within(sheet).getByRole('button', { name: 'Tutup akun' }))
  expect(await screen.findByText('Akun ditutup')).toBeVisible()
  expect(server.lastBody('close_staff')).toMatchObject({ reason: 'Pindah kota' })
  expect(await screen.findByText(/Buka lagi dulu/)).toBeVisible()
  expect(box('Kasir')).toBeDisabled()

  await user.click(press('Buka lagi akun'))
  expect(await screen.findByText('Akun dibuka lagi')).toBeVisible()
  expect(await screen.findByRole('button', { name: 'Tutup akun' })).toBeVisible()
})

it('leaves opening a closed account to the owner', async () => {
  fakeStaffScreen([sampleStaff({ status: 'closed' })])
  openApp(`/staff/${sampleStaff().id}`)
  expect(await screen.findByText(/Buka lagi dulu/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Buka lagi akun' })).not.toBeInTheDocument()
})

it('turns someone away before they were approved', async () => {
  fakeStaffScreen([sampleStaff({ id: 'newcomer', status: 'pending', roles: [] })])
  const user = openApp('/staff/newcomer')
  await user.click(await screen.findByRole('button', { name: 'Tolak' }))
  const sheet = await screen.findByRole('dialog', { name: 'Tolak pendaftaran' })
  await user.click(within(sheet).getByRole('button', { name: 'Tolak' }))
  expect(await screen.findByText('Ditutup')).toBeVisible()
})

it('shows owners and your own access without a way to break them', async () => {
  fakeStaffScreen([
    sampleStaff({
      id: 'me',
      roles: ['admin'],
      can_change_access: false,
      can_change_status: false,
    }),
    sampleStaff({ id: 'owner', is_owner: true, roles: [], can_change_status: false }),
  ])
  openApp('/staff/me')
  expect(await screen.findByText(/hanya bisa diubah admin lain/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Simpan' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Tutup akun' })).not.toBeInTheDocument()
})

it('says that an owner can open everything', async () => {
  fakeStaffScreen([
    sampleStaff({ id: 'owner', is_owner: true, roles: [], can_change_status: false }),
  ])
  openApp('/staff/owner')
  expect(await screen.findByText('Owner bisa membuka semua bagian.')).toBeVisible()
  expect(screen.queryByText('Izin khusus')).not.toBeInTheDocument()
})

it('leads back to the list when the person is unknown', async () => {
  fakeStaffScreen([])
  const user = openApp('/staff/unknown')
  expect(await screen.findByRole('heading', { name: 'Staf ini tidak ada' })).toBeVisible()
  const main = within(screen.getByRole('main'))
  await user.click(main.getAllByRole('link', { name: 'Staf' }).at(-1) as HTMLElement)
  expect(await screen.findByRole('heading', { name: 'Staf' })).toBeVisible()
})
