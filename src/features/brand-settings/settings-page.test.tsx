import { screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { sampleStaff } from '../../../tests/fake-staff'
import { fakeSupabase, openApp, sampleBrand } from '../../../tests/fake-supabase'

it.each([
  [true, 1],
  [false, 0],
])('offers the Doubleco move to a developer only: %s', async (isDeveloper, times) => {
  const me = sampleStaff({ username: 'rina', is_owner: true, is_developer: isDeveloper })
  const server = fakeSupabase({
    brands: [sampleBrand({ is_owner: true, roles: [] })],
    answers: { 'POST /rest/v1/rpc/list_staff': () => [[me]] },
  })
  server.keepSignedIn()
  openApp('/settings')
  expect(await screen.findByRole('link', { name: 'Ukuran' })).toHaveAccessibleDescription(
    'Ukuran gamis dan urutannya.',
  )
  await waitFor(() => expect(server.sent('/rest/v1/rpc/list_staff')).toHaveLength(1))
  await waitFor(() =>
    expect(
      screen.queryAllByRole('link', { name: 'Pindahkan data Doubleco' }),
    ).toHaveLength(times),
  )
})
