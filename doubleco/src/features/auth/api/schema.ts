import { z } from 'zod'

export const loginFormSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, 'Username wajib diisi').max(100),
  password: z.string().min(1, 'Password wajib diisi'),
  remember: z.boolean(),
})

export const sessionTokensSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
})

export const appRoleSchema = z.enum([
  'master',
  'production_head',
  'finishing_head',
  'warehouse',
  'owner',
  'cutter',
])

export type LoginFormInput = z.input<typeof loginFormSchema>
export type LoginFormValues = z.output<typeof loginFormSchema>
export type AppRole = z.infer<typeof appRoleSchema>
export type Me = {
  id: string
  username: string
  displayName: string
  role: AppRole | null
  hasAccess: boolean
  mustChangePassword: boolean
}
