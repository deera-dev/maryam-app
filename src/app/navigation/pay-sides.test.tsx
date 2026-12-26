import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openApp } from '../../../tests/fake-supabase'
import { namesIn, signInAs } from '../../../tests/names-in'

const inside = () => namesIn('navigation', 'Isi menu Upah & gaji')

it.each([
  ['/cash-advances', '/staff-advances', 'Kasbon', 'Kasbon staf'],
  ['/pay-adjustments', '/salary-adjustments', 'Bonus dan denda', 'Bonus dan denda staf'],
])('moves between sewers and staff on %s', async (pieceRate, staff, name, staffName) => {
  signInAs([], true)
  const user = openApp(pieceRate)
  const everyPage = [
    'Bayar upah',
    'Gaji staf',
    'Pekerja',
    'Kasbon',
    'Bonus dan denda',
    'Potong upah',
  ]
  expect(await inside()).toEqual(everyPage)
  expect(await namesIn('navigation', 'Punya siapa')).toEqual(['Borongan', 'Staf'])
  const choice = (label: string) =>
    screen
      .getByRole('navigation', { name: 'Punya siapa' })
      .querySelector(`a[href="${label}"]`)
  expect(choice(pieceRate)).toHaveAttribute('aria-current', 'page')

  await user.click(choice(staff) as Element)
  expect(await screen.findByRole('heading', { level: 1, name: staffName })).toBeVisible()
  expect(user.history.location.pathname).toBe(staff)
  expect(choice(staff)).toHaveAttribute('aria-current', 'page')
  expect(choice(pieceRate)).not.toHaveAttribute('aria-current')
  expect(await inside()).toEqual(everyPage)

  await user.click(choice(pieceRate) as Element)
  expect(await screen.findByRole('heading', { level: 1, name })).toBeVisible()
})

it('stays on the side of the staff from salaries', async () => {
  signInAs([], true)
  openApp('/salaries')
  const bar = await screen.findByRole('navigation', { name: 'Isi menu Upah & gaji' })
  const addresses = [...bar.querySelectorAll('a')].map((link) =>
    link.getAttribute('href'),
  )
  expect(addresses).toContain('/staff-advances')
  expect(addresses).toContain('/salary-adjustments')
  expect(addresses).not.toContain('/cash-advances')
  expect(screen.queryByRole('navigation', { name: 'Punya siapa' })).toBeNull()
})

it('hides the switch from someone who may open one side only', async () => {
  signInAs(['sewing'])
  openApp('/cash-advances')
  expect(await inside()).toEqual([
    'Bayar upah',
    'Pekerja',
    'Kasbon',
    'Bonus dan denda',
    'Potong upah',
  ])
  expect(screen.queryByRole('navigation', { name: 'Punya siapa' })).toBeNull()
})
