import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { namesShown } from '../../../tests/fake-masters'
import { fakeSupabase, openApp, sampleBrand } from '../../../tests/fake-supabase'

const draft = (id: string, changes: object) => ({
  id,
  form_name: 'location',
  record_id: null,
  last_edited_by_name: 'Budi',
  started_by_name: 'Budi',
  editing_by_name: null,
  is_own: false,
  updated_at: '2026-10-05T07:20:00Z',
  ...changes,
})

function openDrafts(path: string) {
  fakeSupabase({
    brands: [sampleBrand({ roles: ['admin'] })],
    answers: {
      'POST /rest/v1/rpc/list_drafts': () => [
        [
          draft('new', {}),
          draft('mine', { form_name: 'brand_settings', record_id: 'b', is_own: true }),
          draft('old', { form_name: 'size', record_id: 's', editing_by_name: 'Sari' }),
          draft('later', { form_name: 'not_known_yet' }),
        ],
      ],
    },
  }).keepSignedIn()
  return openApp(path)
}

it('lists the drafts from the account page, with who filled them in', async () => {
  const user = openDrafts('/account')
  await user.click(await screen.findByRole('link', { name: 'Draf' }))
  expect(await namesShown('Draf')).toEqual([
    'Lokasi baruBudi, 5 Okt 2026 14.20',
    'Pengaturan brandBudi, 5 Okt 2026 14.20',
    'UkuranSedang diisi oleh Sari',
  ])
  const links = within(screen.getByRole('list', { name: 'Draf' })).getAllByRole('link')
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    '/settings/locations/new?draft=new',
    '/settings/brand',
    '/settings/sizes/s',
  ])
})

it('can be searched, filtered and turned around', async () => {
  const user = openDrafts('/account/drafts')
  await namesShown('Draf')
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = await screen.findByRole('dialog', { name: 'Filter' })
  await user.click(within(sheet).getByRole('checkbox', { name: 'Milik saya' }))
  await user.click(within(sheet).getByRole('button', { name: 'Tampilkan' }))
  await waitFor(async () => expect(await namesShown('Draf')).toHaveLength(1))
  await user.type(screen.getByRole('searchbox'), 'ukuran')
  expect(await screen.findByText('Tidak ada yang cocok')).toBeVisible()
})
