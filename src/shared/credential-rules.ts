import { z } from 'zod'
import { isEasyPassword } from '../../supabase/functions/_shared/easy-password'
import { messages } from './messages'

export const newUsernameRule = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._]{3,30}$/, messages.check.username)

export function newPasswordRule(username = '') {
  return z
    .string()
    .min(8, messages.check.password)
    .max(72, messages.check.passwordTooLong)
    .refine((password) => !isEasyPassword(password, username), {
      error: messages.check.easyPassword,
    })
}

export const newLoginRules = z
  .object({ username: newUsernameRule, password: newPasswordRule() })
  .refine(({ username, password }) => !isEasyPassword(password, username), {
    error: messages.check.easyPassword,
    path: ['password'],
  })
