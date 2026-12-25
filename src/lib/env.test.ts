import { describe, expect, it } from 'vitest'
import { bacaEnv, tolakKunciRahasia } from './env'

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
    ['kunci lama', { ...lengkap, VITE_SUPABASE_PUBLISHABLE_KEY: 'eyJcontoh' }],
    ['tidak diisi', {}],
  ])('menolak %s', (_nama, isi) => {
    expect(bacaEnv(isi)).toBeNull()
  })
})

describe('tolakKunciRahasia', () => {
  it.each(['sb_secret_contoh', 'eyJcontoh'])('menghentikan build untuk %s', (kunci) => {
    expect(() => tolakKunciRahasia(kunci)).toThrow('sb_publishable_')
  })

  it.each([undefined, '', 'sb_publishable_contoh'])('membiarkan %s', (kunci) => {
    expect(() => tolakKunciRahasia(kunci)).not.toThrow()
  })
})
