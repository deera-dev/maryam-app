import { screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeDrafts } from '../../../tests/fake-drafts'
import { fakeSupabase, openAccount, openApp } from '../../../tests/fake-supabase'

function openProfile(saveAnswer: [unknown, number] = [null, 204]) {
  const server = fakeSupabase({
    answers: {
      ...fakeDrafts().answers,
      'GET /rest/v1/staff': () => [
        { id: 'staff-rina', full_name: null, phone: null, birth_date: '1998-04-02' },
      ],
      'POST /rest/v1/rpc/save_profile': () => saveAnswer,
    },
  })
  server.keepSignedIn()
  return server
}

it('lets staff fill in their own profile from the account page', async () => {
  const server = openProfile()
  const user = openApp('/')
  await openAccount(user)
  await user.click(await screen.findByRole('link', { name: 'Profil' }))
  expect(await screen.findByLabelText('Tanggal lahir')).toHaveValue('1998-04-02')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi dulu bagian ini.')).toBeVisible()

  await user.type(screen.getByLabelText('Nama lengkap'), ' Rina ')
  await user.type(screen.getByLabelText('Nomor HP'), '0812 3456 7890')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('heading', { name: 'Akun' })).toBeVisible()
  expect(server.sent('/rest/v1/rpc/save_profile')[0]?.body).toMatchObject({
    full_name: 'Rina',
    phone: '0812 3456 7890',
    birth_date: '1998-04-02',
  })
})

it('says it plainly when the profile may not be saved', async () => {
  openProfile([{ code: '42501', message: 'refused' }, 403])
  const user = openApp('/account/profile')
  await user.type(await screen.findByLabelText('Nama lengkap'), 'Rina')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Belum ada izin untuk ini. Minta ke admin atau owner.',
    ),
  )
  expect(screen.getByLabelText('Nama lengkap')).toHaveValue('Rina')
})
