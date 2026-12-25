import { z } from 'zod'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'

const storageKey = 'maryam-errors'
const mostWaiting = 20

const waitingErrorSchema = z.object({
  message: z.string(),
  screen: z.string(),
  stack: z.string().optional(),
  appVersion: z.string(),
  times: z.number(),
})

export type WaitingError = z.infer<typeof waitingErrorSchema>

function readWaiting(): WaitingError[] {
  try {
    return z
      .array(waitingErrorSchema)
      .parse(JSON.parse(readFromDevice(storageKey) ?? '[]'))
  } catch {
    return []
  }
}

function keepWaiting(errors: WaitingError[]) {
  keepOnDevice(storageKey, errors.length > 0 ? JSON.stringify(errors) : null)
}

export function addWaiting(added: WaitingError) {
  const waiting = readWaiting()
  const same = waiting.find(
    ({ message, screen }) => message === added.message && screen === added.screen,
  )
  if (same) same.times += added.times
  else waiting.push(added)
  keepWaiting(waiting.slice(-mostWaiting))
}

export function takeWaiting(): WaitingError | undefined {
  const [first, ...rest] = readWaiting()
  if (first) keepWaiting(rest)
  return first
}
