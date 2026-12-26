import { expect, it } from 'vitest'
import { loginFormSchema } from '@/features/auth/api/schema'

it('reads the username the way Maryam keeps it', () => {
  const login = { username: ' Kepala.Produksi ', password: 'a b', remember: true }
  expect(loginFormSchema.parse(login)).toEqual({
    username: 'kepala.produksi',
    password: 'a b',
    remember: true,
  })
})

it('needs both fields', () => {
  const login = { username: ' ', password: '', remember: true }
  expect(loginFormSchema.safeParse(login).error?.issues).toHaveLength(2)
})
