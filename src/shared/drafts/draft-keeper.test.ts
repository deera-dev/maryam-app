import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { areDraftsKept, createDraftKeeper, waitForLeaving } from './draft-keeper'
import type { DraftOutcome, DraftServer } from './draft-server'

const original = { name: '' }

function openKeeper(draftId: string | null = null) {
  const answer = vi.fn(async (): Promise<DraftOutcome> => 'saved')
  const calls: unknown[][] = []
  const note =
    (action: string) =>
    (...input: unknown[]) => {
      calls.push([action, ...input.slice(1)])
      return answer()
    }
  const server = {
    open: async () => null,
    start: note('start'),
    save: note('save'),
    leave: note('leave'),
    discard: note('discard'),
  } satisfies DraftServer
  const onLeft = vi.fn()
  const keeper = createDraftKeeper({ server, draftId, original, onLeft })
  return { keeper, calls, answer, onLeft }
}

const offline = async () => {
  throw new TypeError('Failed to fetch')
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

it('saves once, a second after the typing stops', async () => {
  const { keeper, calls } = openKeeper()
  keeper.change({ name: 'T' })
  await vi.advanceTimersByTimeAsync(600)
  keeper.change({ name: 'Toko' })
  await vi.advanceTimersByTimeAsync(600)
  expect(calls).toEqual([])
  await vi.advanceTimersByTimeAsync(400)
  expect(calls).toEqual([['start', { name: 'Toko' }, original]])
  expect(keeper.readStatus()).toBe('saved')
  keeper.change({ name: 'Toko 2' })
  await vi.advanceTimersByTimeAsync(1000)
  expect(calls.at(-1)).toEqual(['save', { name: 'Toko 2' }])
})

it('makes no draft while nothing has changed', async () => {
  const { keeper, calls, onLeft } = openKeeper()
  const detach = keeper.attach()
  keeper.change({ name: '' })
  detach()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(calls).toEqual([])
  expect(onLeft).not.toHaveBeenCalled()
})

it('keeps trying while the internet is down, with the latest text', async () => {
  const { keeper, calls, answer } = openKeeper()
  answer.mockImplementationOnce(offline)
  keeper.change({ name: 'Toko' })
  await vi.advanceTimersByTimeAsync(1000)
  expect(keeper.readStatus()).toBe('offline')
  keeper.change({ name: 'Toko 3' })
  await vi.advanceTimersByTimeAsync(5000)
  expect(calls.at(-1)).toEqual(['start', { name: 'Toko 3' }, original])
  expect(keeper.readStatus()).toBe('saved')
})

it('refuses to hand over a form whose text is not saved', async () => {
  const { keeper, answer } = openKeeper()
  answer.mockImplementationOnce(offline)
  keeper.change({ name: 'Toko' })
  await expect(keeper.settle()).rejects.toThrow('Failed to fetch')
})

it('stops saving once someone else took over', async () => {
  const { keeper, calls, answer } = openKeeper('draft')
  answer.mockResolvedValueOnce('taken')
  keeper.change({ name: 'Toko' })
  await expect(keeper.settle()).rejects.toMatchObject({ code: 'DR001' })
  expect(keeper.readStatus()).toBe('taken')
  keeper.change({ name: 'Toko 2' })
  await vi.advanceTimersByTimeAsync(10_000)
  expect(calls).toHaveLength(1)
})

it('notices a take-over while nothing is typed', async () => {
  const { keeper, answer } = openKeeper('draft')
  const changed = vi.fn()
  keeper.subscribe(changed)
  const detach = keeper.attach()
  answer.mockResolvedValueOnce('gone')
  await vi.advanceTimersByTimeAsync(45_000)
  expect(keeper.readStatus()).toBe('gone')
  expect(changed).toHaveBeenCalledOnce()
  detach()
})

it('saves the last letters when the form is left', async () => {
  const { keeper, calls, onLeft } = openKeeper('draft')
  const detach = keeper.attach()
  keeper.change({ name: 'Toko' })
  detach()
  await vi.advanceTimersByTimeAsync(10)
  expect(calls).toEqual([['leave', { name: 'Toko' }]])
  expect(onLeft).toHaveBeenCalledWith('saved')
})

it('keeps trying after the form is left without internet', async () => {
  const { keeper, calls, answer, onLeft } = openKeeper()
  answer.mockImplementationOnce(offline)
  const detach = keeper.attach()
  keeper.change({ name: 'Toko' })
  detach()
  await vi.advanceTimersByTimeAsync(10)
  expect(onLeft).toHaveBeenCalledWith('offline')
  await vi.advanceTimersByTimeAsync(5000)
  expect(calls.map(([action]) => action)).toEqual(['start', 'start', 'leave'])
})

it('does not blame the internet when the server refuses', async () => {
  const { keeper, calls, answer } = openKeeper()
  answer.mockRejectedValue({ code: '23514', message: 'too large' })
  const detach = keeper.attach()
  keeper.change({ name: 'Toko' })
  await vi.advanceTimersByTimeAsync(1000)
  expect(keeper.readStatus()).toBe('refused')
  detach()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(calls).toHaveLength(2)
})

it('lets the next form wait until the last one is saved', async () => {
  const { keeper, answer } = openKeeper('draft')
  let finishSaving = (_outcome: DraftOutcome) => {}
  answer.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finishSaving = resolve
      }),
  )
  const detach = keeper.attach()
  keeper.change({ name: 'Toko' })
  detach()
  await vi.advanceTimersByTimeAsync(1)
  const opened = vi.fn()
  waitForLeaving().then(opened)
  await vi.advanceTimersByTimeAsync(100)
  expect(opened).not.toHaveBeenCalled()
  finishSaving('saved')
  await vi.advanceTimersByTimeAsync(1)
  expect(opened).toHaveBeenCalled()
})

it('leaves nothing behind once the form itself is saved', async () => {
  const { keeper, calls } = openKeeper('draft')
  const detach = keeper.attach()
  keeper.finish()
  detach()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(calls).toEqual([])
})

it('knows about a closed form that could not be sent yet', async () => {
  const { keeper, answer } = openKeeper('draft')
  answer.mockRejectedValueOnce(new TypeError('Failed to fetch'))
  const detach = keeper.attach()
  keeper.change({ name: 'Toko' })
  detach()
  const kept = areDraftsKept()
  await vi.advanceTimersByTimeAsync(100)
  expect(await kept).toBe(false)
  await vi.advanceTimersByTimeAsync(5000)
  const keptLater = areDraftsKept()
  await vi.advanceTimersByTimeAsync(100)
  expect(await keptLater).toBe(true)
})
