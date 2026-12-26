import { QueryClient } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createAppRouter } from '../router'
import { loadAhead } from './load-ahead'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  Reflect.deleteProperty(navigator, 'connection')
})

function followLoading(paths: string[]) {
  const router = createAppRouter()
  const loaded: string[] = []
  router.loadRouteChunk = async (route) => {
    loaded.push(route.fullPath)
  }
  const queryClient = new QueryClient()
  const stop = loadAhead(router, queryClient, paths)
  return { loaded, queryClient, stop }
}

it('loads the menu pages first, then the pages below them', async () => {
  const { loaded } = followLoading(['/suppliers', '/staff'])
  await vi.advanceTimersByTimeAsync(5000)
  expect(loaded.slice(0, 2)).toEqual(['/suppliers', '/staff'])
  expect(loaded).toContain('/suppliers/$supplierId')
  expect(loaded).toContain('/staff/new')
  expect(loaded).not.toContain('/products')
  expect(new Set(loaded).size).toBe(loaded.length)
})

it('waits while the open page loads its data', async () => {
  const { loaded, queryClient } = followLoading(['/suppliers'])
  let arrive = (_: string) => {}
  queryClient.prefetchQuery({
    queryKey: ['example'],
    queryFn: () =>
      new Promise<string>((resolve) => {
        arrive = resolve
      }),
  })
  await vi.advanceTimersByTimeAsync(5000)
  expect(loaded).toEqual([])
  arrive('done')
  await vi.advanceTimersByTimeAsync(5000)
  expect(loaded).toContain('/suppliers')
})

it('loads nothing ahead on a phone that saves data', async () => {
  Object.defineProperty(navigator, 'connection', {
    value: { saveData: true },
    configurable: true,
  })
  const { loaded } = followLoading(['/suppliers'])
  await vi.advanceTimersByTimeAsync(5000)
  expect(loaded).toEqual([])
})

it('stops when the staff member signs out', async () => {
  const { loaded, stop } = followLoading(['/suppliers', '/staff'])
  stop()
  await vi.advanceTimersByTimeAsync(5000)
  expect(loaded).toEqual([])
})
