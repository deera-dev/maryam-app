import { expect, it } from 'vitest'
import { messages } from './messages'

function collectStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (typeof value !== 'object' || value === null) return []
  return Object.values(value).flatMap(collectStrings)
}

const forbidden =
  /berhasil|mohon maaf|silakan|kasir offline|!|\p{Extended_Pictographic}/iu

it.each(collectStrings(messages))('"%s" follows the copy rules', (message) => {
  expect(message).not.toMatch(forbidden)
  expect(message.trim()).toBe(message)
  expect(message).not.toBe('')
})
