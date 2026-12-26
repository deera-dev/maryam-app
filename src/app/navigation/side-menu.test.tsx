import { screen, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openApp } from '../../../tests/fake-supabase'
import { namesIn, signInAs } from '../../../tests/names-in'

beforeEach(() => localStorage.clear())

const allMenu = () => screen.findByRole('list', { name: 'Semua menu' })

it('folds to icons with one press and stays folded on this device', async () => {
  signInAs(['admin'])
  const user = openApp('/fabrics')
  const names = await namesIn('list', 'Semua menu')
  await user.click(await screen.findByRole('button', { name: 'Kecilkan menu' }))
  expect(await namesIn('list', 'Semua menu')).toEqual(names)
  const unfold = screen.getByRole('button', { name: 'Lebarkan menu' })
  expect(unfold).toHaveAttribute('aria-expanded', 'false')
  expect(JSON.stringify({ ...localStorage })).toContain('folded')

  await user.click(unfold)
  expect(screen.getByRole('button', { name: 'Kecilkan menu' })).toHaveAttribute(
    'aria-expanded',
    'true',
  )
  expect(JSON.stringify({ ...localStorage })).not.toContain('folded')
})

it('reaches the pages of a section from its icon', async () => {
  signInAs(['admin'])
  const user = openApp('/fabrics')
  await user.click(await screen.findByRole('button', { name: 'Kecilkan menu' }))
  await user.click(within(await allMenu()).getByRole('link', { name: 'Finishing' }))
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Di finishing' }),
  ).toBeVisible()
  expect(screen.getByRole('button', { name: 'Lebarkan menu' })).toBeVisible()
})
