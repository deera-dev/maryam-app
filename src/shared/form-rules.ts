import { z } from 'zod'
import { messages } from './messages'

export function requiredText(longest: number) {
  return z
    .string()
    .trim()
    .min(1, messages.check.required)
    .max(longest, messages.check.tooLong)
}

export const workerCode = requiredText(20)
  .toUpperCase()
  .regex(/^[A-Z0-9][A-Z0-9 ./-]*$/, messages.check.code)

export const requiredChoice = z.string().min(1, messages.check.choose)

export const optionalPhone = z
  .string()
  .trim()
  .regex(/^$|^[0-9+][0-9 -]{7,19}$/, messages.check.phone)
