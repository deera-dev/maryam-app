import { createAdminClient } from '@supabase/server/core'
import { z } from 'zod'

export const passwordSchema = z.string().min(8).max(72)
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._]{3,30}$/)

export async function createLogin(password: string) {
  const { auth } = createAdminClient()
  const id = crypto.randomUUID()
  const { error } = await auth.admin.createUser({
    id,
    email: `${crypto.randomUUID()}@staff.invalid`,
    password,
    email_confirm: true,
  })
  return { id, error, undo: () => auth.admin.deleteUser(id) }
}
