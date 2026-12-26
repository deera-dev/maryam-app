import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'

it('greets people by their username', async () => {
  fakeSupabase().keepSignedIn()
  openApp('/')
  expect(await screen.findByRole('heading', { name: 'Halo, Rina' })).toBeVisible()
})

it('explains why someone without a role sees nothing yet', async () => {
  fakeSupabase({ brands: [] }).keepSignedIn()
  openApp('/')
  expect(await screen.findByRole('heading', { name: 'Belum punya peran' })).toBeVisible()
  expect(screen.getByText('rina')).toBeVisible()
})
