import { describe, expect, it } from 'vitest'
import { bacaEnv } from './env'

const lengkap = {
  VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_contoh',
}

describe('bacaEnv', () => {
  it('mengembalikan isi yang lengkap', () => {
    expect(bacaEnv({ ...lengkap, MODE: 'test' })).toEqual(lengkap)
  })

  it.each([
    ['alamat kosong', { ...lengkap, VITE_SUPABASE_URL: '' }],
    ['alamat bukan web', { ...lengkap, VITE_SUPABASE_URL: 'javascript:alert(1)' }],
    ['kunci kosong', { ...lengkap, VITE_SUPABASE_PUBLISHABLE_KEY: '' }],
    ['kunci rahasia', { ...lengkap, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_contoh' }],
    ['tidak diisi', {}],
  ])('menolak %s', (_nama, isi) => {
    expect(bacaEnv(isi)).toBeNull()
  })
})
