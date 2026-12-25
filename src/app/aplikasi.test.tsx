import { createMemoryHistory } from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import type { Env } from '@/lib/env'
import { Aplikasi } from './aplikasi'
import { AdaMasalah } from './halaman'

const env: Env = {
  VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_contoh',
}

function buka(alamat: string) {
  const history = createMemoryHistory({ initialEntries: [alamat] })
  render(<Aplikasi env={env} history={history} />)
  return userEvent.setup()
}

it('membuka Beranda', async () => {
  buka('/')
  expect(await screen.findByRole('heading', { name: 'Beranda' })).toBeVisible()
  expect(screen.getByText('Belum ada tugas')).toBeVisible()
})

it('mengarahkan alamat yang salah ke Beranda', async () => {
  const orang = buka('/alamat-salah')
  expect(await screen.findByRole('heading', { name: 'Halaman tidak ada' })).toBeVisible()
  await orang.click(screen.getByRole('link', { name: 'Ke Beranda' }))
  expect(await screen.findByRole('heading', { name: 'Beranda' })).toBeVisible()
})

it('menahan aplikasi kalau pengaturannya belum lengkap', () => {
  render(<Aplikasi env={null} />)
  expect(screen.getByRole('heading', { name: 'Aplikasi belum siap' })).toBeVisible()
  expect(screen.queryByRole('heading', { name: 'Beranda' })).not.toBeInTheDocument()
})

it('memberi tombol Coba lagi saat ada masalah', async () => {
  const cobaLagi = vi.fn()
  render(<AdaMasalah reset={cobaLagi} />)
  await userEvent.setup().click(screen.getByRole('button', { name: 'Coba lagi' }))
  expect(cobaLagi).toHaveBeenCalledOnce()
})
