import { act, fireEvent, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useIdle } from './idle'

const minute = 60_000

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

it('notices when nobody touches the app for the whole limit', () => {
  const { result } = renderHook(() => useIdle(5))
  act(() => vi.advanceTimersByTime(4 * minute))
  expect(result.current).toBe(false)
  act(() => vi.advanceTimersByTime(2 * minute))
  expect(result.current).toBe(true)
})

it('starts counting again after a touch', () => {
  const { result } = renderHook(() => useIdle(5))
  act(() => vi.advanceTimersByTime(4 * minute))
  fireEvent.pointerDown(window)
  act(() => vi.advanceTimersByTime(4 * minute))
  expect(result.current).toBe(false)
})

it('does not let a late touch revive an expired session', () => {
  const { result } = renderHook(() => useIdle(5))
  vi.setSystemTime(Date.now() + 6 * minute)
  fireEvent.pointerDown(window)
  expect(result.current).toBe(true)
})
