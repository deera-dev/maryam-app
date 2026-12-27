import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'
import { nameField, openSettings, rename, save } from '../../../tests/open-settings'

it('saves the settings, and says so', async () => {
  const { user, savedForms } = openSettings()
  await rename(user, 'Brand Baru')
  await user.type(screen.getByLabelText('Nomor WhatsApp'), '0812 3456 7890')
  await user.clear(screen.getByLabelText('Struk'))
  await user.type(screen.getByLabelText('Struk'), 'rc')
  await user.selectOptions(screen.getByLabelText(/Keluar sendiri/), 'Setelah 1 jam')
  await user.type(screen.getByLabelText(/^Batas hari di penjahit/), '14')
  await save(user)
  expect(await screen.findByText('Tersimpan')).toBeVisible()
  expect(savedForms()[0]?.body).toMatchObject({
    brand_id: '20000000-0000-4000-8000-000000000001',
    name: 'Brand Baru',
    whatsapp_number: '0812 3456 7890',
    session_timeout_minutes: 60,
    sewing_day_limit: 14,
    prefixes: { delivery_note: 'SJ', receipt: 'RC', payment_slip: 'NT' },
    draft_id: expect.any(String),
    editing_key: expect.any(String),
  })
})

it('explains what is wrong under each field', async () => {
  const { user, savedForms } = openSettings()
  await user.clear(await nameField())
  await user.type(screen.getByLabelText('Nomor WhatsApp'), '0812')
  await user.type(screen.getByLabelText(/^Batas hari di penjahit/), '400')
  await user.clear(screen.getByLabelText('Nota upah'))
  await user.type(screen.getByLabelText('Nota upah'), 'sj')
  await save(user)
  expect(await screen.findByText('Isi dulu bagian ini.')).toBeVisible()
  expect(screen.getByText(/Tulis nomor yang lengkap/)).toBeVisible()
  expect(screen.getByText(/^Isi 1 sampai 365 hari/)).toBeVisible()
  expect(screen.getByLabelText('Nota upah')).toHaveAccessibleDescription(
    /sudah dipakai jenis lain/,
  )
  expect(savedForms()).toEqual([])
})

it('is closed for staff who do not manage the brand', async () => {
  fakeSupabase().keepSignedIn()
  openApp('/settings/brand')
  expect(
    await screen.findByText('Belum ada izin untuk ini. Minta ke admin atau owner.'),
  ).toBeVisible()
  expect(screen.queryByLabelText('Nama brand')).not.toBeInTheDocument()
})
