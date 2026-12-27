import { screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeDrafts } from '../../../tests/fake-drafts'
import { namesShown } from '../../../tests/fake-masters'
import { fakeSupabase, openApp, sampleBrand } from '../../../tests/fake-supabase'

const black = { id: 'black', name: 'Hitam', archived_at: null as string | null }

function open(path: string, role: 'admin' | 'fabric_warehouse' = 'admin') {
  const server = fakeSupabase({
    brands: [sampleBrand({ roles: [role] })],
    answers: {
      ...fakeDrafts().answers,
      'POST /rest/v1/rpc/list_drafts': () => [[]],
      'POST /rest/v1/rpc/list_names': () => [[black]],
      'GET /rest/v1/colors': () => [[black]],
      'POST /rest/v1/rpc/save_name': () => [null, 204],
      'POST /rest/v1/rpc/set_name_archived': () => [null, 204],
    },
  })
  server.keepSignedIn()
  const lastBody = (name: string) => server.sent(`/rest/v1/rpc/${name}`).at(-1)?.body
  return { lastBody, user: openApp(path) }
}

it.each([
  ['Jenis bahan', 'fabric_types'],
  ['Warna', 'colors'],
  ['Jenis alat', 'supply_types'],
  ['Jenis tambahan', 'addition_kinds'],
  ['Jenis potongan', 'deduction_kinds'],
])('opens %s from the settings', async (title, list) => {
  const { lastBody, user } = open('/settings')
  await user.click(await screen.findByRole('link', { name: title }))
  expect(await namesShown(title)).toEqual(['Hitam'])
  expect(lastBody('list_names')).toMatchObject({ list, sort: 'name' })
})

it('lets the warehouse add a color and go back to where it was', async () => {
  const { lastBody, user } = open('/settings/names/colors', 'fabric_warehouse')
  await user.click(await screen.findByRole('link', { name: 'Tambah warna' }))
  await user.type(await screen.findByLabelText('Nama warna'), ' Sage ')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await namesShown('Warna')).toHaveLength(1)
  expect(lastBody('save_name')).toMatchObject({ list: 'colors', name: 'Sage' })
})

it('keeps fabric types for managers', async () => {
  open('/settings/names/fabric_types', 'fabric_warehouse')
  expect(await screen.findByText(/Belum ada izin untuk ini/)).toBeVisible()
})

it('renames and archives a color', async () => {
  const { lastBody, user } = open('/settings/names/colors/black')
  await user.type(await screen.findByLabelText('Nama warna'), ' pekat')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(lastBody('save_name')).toMatchObject({
      name_id: 'black',
      name: 'Hitam pekat',
    }),
  )
  await user.click(await screen.findByRole('button', { name: 'Arsipkan' }))
  await waitFor(() =>
    expect(lastBody('set_name_archived')).toEqual({
      list: 'colors',
      name_id: 'black',
      archived: true,
    }),
  )
})

it.each(['colors', 'fabric_types', 'supply_types', 'addition_kinds', 'deduction_kinds'])(
  'shows right away that a name in %s is archived',
  async (list) => {
    let archivedAt: string | null = null
    const server = fakeSupabase({
      brands: [sampleBrand({ roles: ['admin'] })],
      answers: {
        ...fakeDrafts().answers,
        [`GET /rest/v1/${list}`]: () => [[{ ...black, archived_at: archivedAt }]],
        'POST /rest/v1/rpc/set_name_archived': () => {
          archivedAt = '2026-12-26T07:36:41Z'
          return [null, 204]
        },
      },
    })
    server.keepSignedIn()
    const user = openApp(`/settings/names/${list}/black`)
    await user.click(await screen.findByRole('button', { name: 'Arsipkan' }))
    expect(await screen.findByRole('button', { name: 'Pulihkan' })).toBeVisible()
  },
)
