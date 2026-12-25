import { createMemoryHistory } from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import type { Env } from '@/lib/env'
import { App } from './app'
import { ErrorPage } from './pages'

const env: Env = {
  VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
}

function openAt(path: string) {
  const history = createMemoryHistory({ initialEntries: [path] })
  render(<App env={env} history={history} />)
  return userEvent.setup()
}

it('opens the home page', async () => {
  openAt('/')
  expect(await screen.findByRole('heading', { name: 'Beranda' })).toBeVisible()
  expect(screen.getByText('Belum ada tugas')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Maryam Premium' })).toBeVisible()
})

it('leads an unknown address back to the home page', async () => {
  const user = openAt('/unknown')
  expect(await screen.findByRole('heading', { name: 'Halaman tidak ada' })).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Ke Beranda' }))
  expect(await screen.findByRole('heading', { name: 'Beranda' })).toBeVisible()
})

it('holds the app back while its settings are incomplete', () => {
  render(<App env={null} />)
  expect(screen.getByRole('heading', { name: 'Aplikasi belum siap' })).toBeVisible()
  expect(screen.queryByRole('heading', { name: 'Beranda' })).not.toBeInTheDocument()
})

it('offers a retry button after an error', async () => {
  const reset = vi.fn()
  render(<ErrorPage reset={reset} />)
  await userEvent.setup().click(screen.getByRole('button', { name: 'Coba lagi' }))
  expect(reset).toHaveBeenCalledOnce()
})
