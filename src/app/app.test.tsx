import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { brandTheme } from '@/shared/theme/brand-color'
import { applyRememberedBrandColor } from '@/shared/theme/use-brand-color'
import { fakeSupabase, openApp, sampleBrand } from '../../tests/fake-supabase'
import { App } from './app'
import { ErrorPage } from './pages'

it('opens the home page for signed-in staff', async () => {
  fakeSupabase().keepSignedIn()
  openApp('/')
  expect(await screen.findByRole('heading', { name: /^Halo/ })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Maryam Premium' })).toBeVisible()
})

it('leads an unknown address back to the home page', async () => {
  fakeSupabase().keepSignedIn()
  const user = openApp('/unknown')
  expect(await screen.findByRole('heading', { name: 'Halaman tidak ada' })).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Ke Beranda' }))
  expect(await screen.findByRole('heading', { name: /^Halo/ })).toBeVisible()
})

it('holds the app back while its settings are incomplete', () => {
  render(<App client={null} />)
  expect(screen.getByRole('heading', { name: 'Aplikasi belum siap' })).toBeVisible()
  expect(screen.queryByRole('heading', { name: /^Halo/ })).not.toBeInTheDocument()
})

it('offers a retry button after an error', async () => {
  const reset = vi.fn()
  render(<ErrorPage error={new Error('example')} reset={reset} />)
  await userEvent.setup().click(screen.getByRole('button', { name: 'Coba lagi' }))
  expect(reset).toHaveBeenCalledOnce()
})

it('shows the color of the brand', async () => {
  fakeSupabase({ brands: [sampleBrand({ primary_color: '#2f5d62' })] }).keepSignedIn()
  openApp('/')
  await screen.findByRole('heading', { name: /^Halo/ })
  const { style } = document.documentElement
  const [light] = brandTheme('#2f5d62').satin
  expect(style.getPropertyValue('--satin-light')).toBe(light)
  document.documentElement.removeAttribute('style')
  applyRememberedBrandColor()
  expect(style.getPropertyValue('--satin-light')).toBe(light)
})
