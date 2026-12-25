import { z } from 'zod'
import { messages } from '@/shared/messages'

const password = z
  .string()
  .min(8, messages.check.password)
  .max(72, messages.check.passwordTooLong)

const email = z.string().trim().pipe(z.email(messages.check.email))

export const signInRules = z.object({
  username: z.string().trim().min(1, messages.check.required),
  password: z.string().min(1, messages.check.required),
})

export const signUpRules = z.object({
  email,
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._]{3,30}$/, messages.check.username),
  password,
  brandSubdomain: z.string().min(1, messages.check.required),
})

export const forgotPasswordRules = z.object({ email })

export const newPasswordRules = z.object({ password })

export const codeRules = z.object({
  code: z
    .string()
    .transform((value) => value.replace(/\s/g, ''))
    .pipe(z.string().regex(/^\d{6}$/, messages.check.code)),
})
