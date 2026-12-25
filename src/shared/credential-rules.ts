import { z } from 'zod'
import { messages } from './messages'

export const newUsernameRule = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._]{3,30}$/, messages.check.username)

export const newPasswordRule = z
  .string()
  .min(8, messages.check.password)
  .max(72, messages.check.passwordTooLong)
