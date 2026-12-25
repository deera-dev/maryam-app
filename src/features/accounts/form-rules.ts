import { z } from 'zod'
import { messages } from '@/shared/messages'

const password = z
  .string()
  .min(8, messages.check.password)
  .max(72, messages.check.passwordTooLong)

export const signInRules = z.object({
  username: z.string().trim().min(1, messages.check.required),
  password: z.string().min(1, messages.check.required),
})

export const signUpRules = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._]{3,30}$/, messages.check.username),
  password,
  brandSubdomain: z.string().min(1, messages.check.required),
})
