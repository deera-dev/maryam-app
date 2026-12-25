import { screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeMasters, namesShown } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'

const cutter = () => ({
  id: 'wawan',
  name: 'Wawan',
  initials: 'W',
  archived_at: null as string | null,
})

function open(path: string, roles: ['admin'] | ['cutting'] = ['admin']) {
  const server = fakeMasters('cutters', [cutter()], { roles })
  server.state.answers['POST /rest/v1/rpc/suggest_initials'] = () => ['WI']
  return { server, user: openApp(path) }
}

it('is reached from the settings', async () => {
  const { user } = open('/settings')
  await user.click(await screen.findByRole('link', { name: 'Tukang potong' }))
  expect(await namesShown('Tukang potong')).toEqual(['WawanW'])
})

it('fills in the initials, which can be typed over', async () => {
  const { server, user } = open('/settings/cutters/new')
  await user.type(await screen.findByLabelText('Nama tukang potong'), 'Wira')
  await user.click(screen.getByLabelText('Inisial'))
  await waitFor(() => expect(screen.getByLabelText('Inisial')).toHaveValue('WI'))
  await user.clear(screen.getByLabelText('Inisial'))
  await user.type(screen.getByLabelText('Inisial'), '7')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi 1 atau 2 huruf.')).toBeVisible()
  await user.clear(screen.getByLabelText('Inisial'))
  await user.type(screen.getByLabelText('Inisial'), 'wr')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_cutter')).toMatchObject({
      name: 'Wira',
      initials: 'WR',
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toBe('/settings/cutters'))
})

it.each([
  ['cutters_initials_key', 'Inisial', /Inisial ini sudah dipakai/],
  ['cutters_name_key', 'Nama tukang potong', /nama ini sudah ada/],
])('says which part is taken: %s', async (constraint, field, text) => {
  const { server, user } = open('/settings/cutters/wawan')
  server.refuseWith([{ code: '23505', message: `violates "${constraint}"` }, 409])
  await user.type(await screen.findByLabelText('Nama tukang potong'), ' baru')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(screen.getByLabelText(field)).toHaveAccessibleDescription(text),
  )
})

it('archives a cutter', async () => {
  const { server, user } = open('/settings/cutters/wawan')
  await user.click(await screen.findByRole('button', { name: 'Arsipkan' }))
  await waitFor(() =>
    expect(server.lastBody('set_cutter_archived')).toEqual({
      cutter_id: 'wawan',
      archived: true,
    }),
  )
})

it('stays closed to cutting staff', async () => {
  open('/settings/cutters', ['cutting'])
  expect(await screen.findByText(/Belum ada izin untuk ini/)).toBeVisible()
})
