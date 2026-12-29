import { z } from 'zod'
import { newPasswordRule } from '@/shared/credential-rules'
import { messages } from '@/shared/messages'

export const signInRules = z.object({
  username: z.string().trim().min(1, messages.check.required),
  password: z.string().min(1, messages.check.required),
})

export const forgotPasswordRules = signInRules.pick({ username: true })

export function newPasswordRules(username: string) {
  return z.object({ next: newPasswordRule(username) })
}

export function ownPasswordRules(username: string) {
  return newPasswordRules(username).extend({
    current: z.string().min(1, messages.check.required),
  })
}

export type OwnPassword = z.infer<ReturnType<typeof ownPasswordRules>>
