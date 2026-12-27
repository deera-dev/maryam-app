import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeSupabase, openApp, sampleBrand } from '../../../tests/fake-supabase'
import { namesIn } from '../../../tests/names-in'

const waiting = 'POST /rest/v1/rpc/my_waiting_work'

function openOwnerHome(rows: { kind: string; amount: number }[]) {
  const server = fakeSupabase({ brands: [sampleBrand({ is_owner: true, roles: [] })] })
  server.state.answers[waiting] = () => [rows]
  server.keepSignedIn()
  return openApp('/')
}

const waitingIn = async (name: string) =>
  within(await screen.findByRole('region', { name }))
    .queryAllByRole('link')
    .map((link) => link.textContent)

it('puts the decisions of the owner above the work of others', async () => {
  openOwnerHome([
    { kind: 'uncarded_cut', amount: 4 },
    { kind: 'deduction', amount: 2 },
    { kind: 'staff_approval', amount: 1 },
  ])
  await screen.findByText('kode belum punya kartu')
  expect(await waitingIn('Menunggu kamu')).toEqual([
    '2 usulan potongan upah',
    '1 staf baru minta akses',
  ])
  expect(await waitingIn('Menunggu tim')).toEqual(['4 kode belum punya kartu'])
  const headings = screen.getAllByRole('heading', { level: 2 })
  expect(headings.map(({ textContent }) => textContent)).toEqual([
    'Baru pertama kali? Mulai dari sini.',
    'Menunggu kamu',
    'Barang lagi di mana',
    'Angka penting',
    'Sering dibuka',
    'Menunggu tim',
  ])
})

it('says so when no decision waits, and leaves out the empty list of the team', async () => {
  openOwnerHome([])
  expect(await screen.findByText('Tidak ada yang menunggu')).toBeVisible()
  expect(screen.queryByRole('region', { name: 'Menunggu tim' })).toBeNull()
  expect(await namesIn('navigation', 'Sering dibuka')).toHaveLength(4)
})

it('shows a hint until it is read, and again after asking in the account', async () => {
  const user = openOwnerHome([])
  const hint = () =>
    screen.queryByRole('complementary', { name: 'Baru pertama kali? Mulai dari sini.' })
  await user.click(await screen.findByRole('button', { name: 'Oke' }))
  expect(hint()).toBeNull()
  await user.click(screen.getAllByRole('link', { name: 'Akun' })[0] as HTMLElement)
  await user.click(await screen.findByRole('button', { name: 'Tampilkan petunjuk lagi' }))
  expect(await screen.findByText('Petunjuknya muncul lagi di tiap layar')).toBeVisible()
  await user.click(screen.getAllByRole('link', { name: 'Beranda' })[0] as HTMLElement)
  await screen.findByRole('heading', { name: 'Menunggu kamu' })
  expect(hint()).toBeVisible()
})
