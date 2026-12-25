import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeMasters, namesShown } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'

const sample = () => ({
  id: 'store',
  name: 'Toko 1',
  kind: 'store',
  address: 'Blok A' as string | null,
  archived_at: null as string | null,
})
const closed = () => ({ ...sample(), id: 'old', name: 'Toko lama', archived_at: 'x' })

it('is reached from the menu', async () => {
  fakeMasters('locations', [sample(), closed()])
  const user = openApp('/menu')
  const [settings] = await screen.findAllByRole('link', { name: 'Pengaturan brand' })
  if (settings) await user.click(settings)
  await user.click(await screen.findByRole('link', { name: 'Lokasi' }))
  expect(await namesShown('Lokasi')).toEqual(['Toko 1Toko · Blok A'])
})

it('shows archived locations when asked', async () => {
  const server = fakeMasters('locations', [sample(), closed()])
  const user = openApp('/settings/locations')
  await namesShown('Lokasi')
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = await screen.findByRole('dialog', { name: 'Filter' })
  await user.click(within(sheet).getByRole('checkbox', { name: 'Toko' }))
  await user.click(within(sheet).getByRole('checkbox', { name: 'Diarsipkan' }))
  await user.click(within(sheet).getByRole('button', { name: 'Tampilkan' }))
  await waitFor(async () =>
    expect(await namesShown('Lokasi')).toEqual(['Toko lamaToko · Blok ADiarsipkan']),
  )
  expect(server.lastBody('list_locations')).toMatchObject({
    only_kinds: ['store'],
    only_statuses: ['archived'],
    sort: 'name',
  })
})

it('adds a location and goes back to the list', async () => {
  const server = fakeMasters('locations', [sample()])
  const user = openApp('/settings/locations')
  await user.click(await screen.findByRole('link', { name: 'Tambah lokasi' }))
  await user.type(await screen.findByLabelText('Nama lokasi'), ' Gudang 2 ')
  await user.selectOptions(screen.getByLabelText('Jenis'), 'Gudang bahan')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Tersimpan')).toBeVisible()
  expect(server.lastBody('save_location')).toMatchObject({
    name: 'Gudang 2',
    kind: 'fabric_warehouse',
    address: '',
    location_id: expect.any(String),
    draft_id: expect.any(String),
  })
  expect(await namesShown('Lokasi')).toHaveLength(1)
})

it('says which name is taken, under the field', async () => {
  const server = fakeMasters('locations', [])
  server.refuseWith([{ code: '23505', message: 'duplicate' }, 409])
  const user = openApp('/settings/locations/new')
  await user.type(await screen.findByLabelText('Nama lokasi'), 'Toko 1')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(screen.getByLabelText('Nama lokasi')).toHaveAccessibleDescription(
      /sudah ada. Pakai nama lain/,
    ),
  )
})

it('lets someone go on with the draft of a colleague', async () => {
  const server = fakeMasters('locations', [])
  server.drafts.kept.push({
    id: 'theirs',
    form_name: 'location',
    record_id: null,
    content: { name: 'Setengah jadi', kind: 'store', address: '' },
    original: { name: '', kind: 'store', address: '' },
    updated_at: '2026-12-22T07:20:00Z',
    last_edited_by_name: 'Budi',
    editing_by_name: null,
    editing_key: null,
  })
  server.others.push({
    id: 'theirs',
    record_id: null,
    is_own: false,
    last_edited_by_name: 'Budi',
    updated_at: '2026-12-22T07:20:00Z',
  })
  const user = openApp('/settings/locations/new?draft=other')
  await user.click(await screen.findByRole('link', { name: /Budi/ }))
  await waitFor(() =>
    expect(screen.getByLabelText('Nama lokasi')).toHaveValue('Setengah jadi'),
  )
  expect(user.history.location.search).toBe('?draft=theirs')
})

it('archives a location, and undoes it', async () => {
  const server = fakeMasters('locations', [sample()])
  const user = openApp('/settings/locations/store')
  await user.click(await screen.findByRole('button', { name: 'Arsipkan' }))
  await user.click(await screen.findByRole('button', { name: 'Batalkan' }))
  await waitFor(() =>
    expect(server.lastBody('set_location_archived')).toEqual({
      location_id: 'store',
      archived: false,
    }),
  )
  expect(await screen.findByRole('button', { name: 'Arsipkan' })).toBeVisible()
})

it('shows what changed in the history', async () => {
  fakeMasters('locations', [sample()])
  const user = openApp('/settings/locations/store')
  await user.click(await screen.findByRole('tab', { name: 'Riwayat' }))
  expect(await screen.findByText('Nama lokasi: Nama lama → Nama baru')).toBeVisible()
})

it('says so when a location does not exist', async () => {
  fakeMasters('locations', [])
  openApp('/settings/locations/nothing')
  expect(await screen.findByText('Data ini tidak ada')).toBeVisible()
})
