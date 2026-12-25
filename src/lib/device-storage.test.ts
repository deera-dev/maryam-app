import { afterEach, expect, it, vi } from 'vitest'
import { keepOnDevice, readFromDevice } from './device-storage'

afterEach(() => {
  vi.restoreAllMocks()
})

it('keeps a value until it is taken away', () => {
  keepOnDevice('example', 'value')
  expect(readFromDevice('example')).toBe('value')
  keepOnDevice('example', null)
  expect(readFromDevice('example')).toBeNull()
})

it('carries on when the browser blocks storage', () => {
  const blocked = () => {
    throw new DOMException('blocked', 'SecurityError')
  }
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)
  expect(readFromDevice('example')).toBeNull()
  expect(() => keepOnDevice('example', 'value')).not.toThrow()
})
