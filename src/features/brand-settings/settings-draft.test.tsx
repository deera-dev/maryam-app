import { act, screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeDrafts } from '../../../tests/fake-drafts'
import {
  brand,
  nameField,
  openSettings,
  rename,
  save,
} from '../../../tests/open-settings'

const draft = { record_id: brand.id, content: { name: 'Brand Setengah Jadi' } }
const heldBySari = { ...draft, editing_key: 'sari', editing_by_name: 'Sari' }

it('keeps the text when the form is left, and continues from it', async () => {
  const { user, drafts } = openSettings()
  await rename(user, 'Brand Set')
  await user.click(screen.getByRole('link', { name: 'Maryam Premium' }))
  expect(await screen.findByText('Disimpan sebagai draf')).toBeVisible()
  expect(drafts.kept[0]).toMatchObject({
    content: { name: 'Brand Set' },
    editing_key: null,
  })
  act(() => user.history.push('/settings/brand'))
  await waitFor(async () => expect(await nameField()).toHaveValue('Brand Set'))
  expect(screen.getByText(/^Draf dari .+, terakhir diisi Rina$/)).toBeVisible()
})

it('starts over, and brings the draft back on second thought', async () => {
  const { user, drafts } = openSettings(fakeDrafts([draft]))
  expect(await nameField()).toHaveValue('Brand Setengah Jadi')
  await user.click(screen.getByRole('button', { name: 'Mulai baru' }))
  await waitFor(async () => expect(await nameField()).toHaveValue('Brand Contoh Satu'))
  expect(drafts.kept).toEqual([])
  await user.click(await screen.findByRole('button', { name: 'Batalkan' }))
  await waitFor(async () => expect(await nameField()).toHaveValue('Brand Setengah Jadi'))
})

it('only shows the form while someone else fills it in, until it is taken over', async () => {
  const { user } = openSettings(fakeDrafts([heldBySari]))
  expect(await screen.findByText('Sedang diisi oleh Sari')).toBeVisible()
  expect(await nameField()).toBeDisabled()
  expect(await nameField()).toHaveValue('Brand Setengah Jadi')
  expect(screen.queryByRole('button', { name: 'Simpan' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Ambil alih' }))
  await waitFor(async () => expect(await nameField()).toBeEnabled())
})

it('stops the first person once someone took over', async () => {
  const { user, drafts, savedForms } = openSettings(fakeDrafts([draft]))
  expect(await nameField()).toBeEnabled()
  Object.assign(drafts.kept[0] ?? {}, {
    editing_key: 'sari',
    editing_by_name: 'Sari',
    content: { name: 'Punya Sari' },
  })
  await user.type(await nameField(), '!')
  await save(user)
  expect(await screen.findByText('Sedang diisi oleh Sari')).toBeVisible()
  expect(await nameField()).toHaveValue('Punya Sari')
  expect(screen.getByText(/Draf ini diambil alih\./)).toBeVisible()
  expect(savedForms()).toEqual([])
})

it('holds back when someone else changed the same field, then saves on a second press', async () => {
  const { user, saved, savedForms } = openSettings()
  await rename(user, 'Brand Baru')
  saved.name = 'Brand Lain'
  saved.brand_settings.address = 'Blok F'
  await save(user)
  expect(await screen.findByText('Brand Lain')).toBeVisible()
  expect(screen.getByRole('alert')).toHaveTextContent('Nama brand: Brand Lain')
  expect(await nameField()).toHaveValue('Brand Baru')
  expect(savedForms()).toEqual([])
  await save(user)
  await waitFor(() => expect(savedForms()).toHaveLength(1))
  expect(savedForms()[0]?.body).toMatchObject({ name: 'Brand Baru', address: 'Blok F' })
})

it('keeps the text on screen and says it is not saved while the internet is down', async () => {
  const { user, state, savedForms } = openSettings()
  await nameField()
  state.offline = true
  await rename(user, 'Brand Baru')
  expect(
    await screen.findByText(
      'Internet putus. Isian belum tersimpan.',
      {},
      { timeout: 3000 },
    ),
  ).toBeVisible()
  expect(await nameField()).toHaveValue('Brand Baru')
  await save(user)
  expect(await screen.findByRole('alert')).toHaveTextContent(/Internet putus/)
  state.offline = false
  await save(user)
  await waitFor(() => expect(savedForms()).toHaveLength(1))
})

it('tells people when the draft was already saved by someone else', async () => {
  const { user, drafts } = openSettings(fakeDrafts([draft]))
  await nameField()
  drafts.kept.length = 0
  await user.type(await nameField(), '!')
  await save(user)
  expect(await screen.findByText('Draf ini sudah disimpan atau dibuang.')).toBeVisible()
  await waitFor(async () => expect(await nameField()).toHaveValue('Brand Contoh Satu'))
})
