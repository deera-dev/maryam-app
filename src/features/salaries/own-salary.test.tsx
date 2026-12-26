import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openSalaries } from '../../../tests/fake-salaries'

const ownHint = 'Gaji sendiri tidak bisa diubah atau dibayar sendiri. Minta ke owner.'

function openAsRina(path: string, isOwner = false) {
  const opened = openSalaries('/', 'finance', ['view_salary'], isOwner)
  opened.server.state.account.id = 'rina'
  opened.user.history.push(path)
  return opened
}

const button = (name: string) => screen.queryByRole('button', { name })
const link = (name: string) => screen.queryByRole('link', { name })

it('lets finance read their own salary, not change or pay it', async () => {
  openAsRina('/salaries/staff/rina')
  expect(await screen.findByText(ownHint)).toBeVisible()
  expect(screen.getByText('Uang makan')).toBeVisible()
  expect(button('Bayar gaji')).not.toBeInTheDocument()
  expect(link('Ubah gaji')).not.toBeInTheDocument()
  expect(link('Catat bonus atau denda staf')).not.toBeInTheDocument()
})

it('closes the page that sets their own salary', async () => {
  openAsRina('/salaries/staff/rina/parts')
  expect(await screen.findByText(ownHint)).toBeVisible()
  expect(screen.queryByLabelText('Gaji pokok')).not.toBeInTheDocument()
})

it('pays everyone but themselves', async () => {
  const { state, user } = openAsRina('/')
  state.budi = 'unpaid'
  user.history.push('/salaries')
  await user.click(await screen.findByRole('button', { name: 'Bayar gaji' }))
  const sheet = within(await screen.findByRole('dialog'))
  expect(sheet.getByText('Budi Contoh')).toBeVisible()
  expect(sheet.queryByText('Rina Contoh')).not.toBeInTheDocument()
})

it('keeps finance from voiding their own slip', async () => {
  openAsRina('/salaries/slips/slip')
  expect(await screen.findByText('Uang makan')).toBeVisible()
  expect(button('Batalkan pembayaran')).not.toBeInTheDocument()
})

it('lets an owner handle their own salary', async () => {
  openAsRina('/salaries/staff/rina', true)
  expect(await screen.findByRole('button', { name: 'Bayar gaji' })).toBeVisible()
  expect(screen.queryByText(ownHint)).not.toBeInTheDocument()
})
