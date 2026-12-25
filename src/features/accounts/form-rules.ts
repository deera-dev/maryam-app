import { z } from 'zod'
import { newPasswordRule, newUsernameRule } from '@/shared/credential-rules'
import { messages } from '@/shared/messages'

export const signInRules = z.object({
  username: z.string().trim().min(1, messages.check.required),
  password: z.string().min(1, messages.check.required),
})

export const forgotPasswordRules = signInRules.pick({ username: true })

export const newPasswordRules = z.object({ next: newPasswordRule })

export const signUpRules = z.object({
  username: newUsernameRule,
  password: newPasswordRule,
  brandSubdomain: z.string().min(1, messages.check.required),
})

export const ownPasswordRules = z.object({
  current: z.string().min(1, messages.check.required),
  next: newPasswordRule,
})
