import { isConnectionError } from '@/shared/error-messages'
import { isSameContent } from './draft-content'
import type { DraftContent, DraftOutcome, DraftServer } from './draft-server'

export type DraftStatus = 'idle' | 'saved' | 'offline' | 'refused' | 'taken' | 'gone'

type KeeperOptions = {
  server: DraftServer
  draftId: string | null
  original: DraftContent
  onLeft: (status: DraftStatus) => void
}

const saveDelay = 1000
const retryDelay = 5000
const beatDelay = 45_000
const longestWait = 3000

const leaving = new Set<Promise<unknown>>()
const unsent = new Set<string>()

const wait = (delay: number) => new Promise((resolve) => setTimeout(resolve, delay))

export async function waitForLeaving() {
  await wait(0)
  await Promise.race([Promise.allSettled(leaving), wait(longestWait)])
}

export async function areDraftsKept() {
  await waitForLeaving()
  return leaving.size === 0 && unsent.size === 0
}

export class LostDraftError extends Error {
  code: string

  constructor(status: 'taken' | 'gone') {
    super(`Draft is ${status}`)
    this.code = status === 'taken' ? 'DR001' : 'DR002'
  }
}

export function createDraftKeeper({ server, draftId, original, onLeft }: KeeperOptions) {
  const id = draftId ?? crypto.randomUUID()
  const listeners = new Set<() => void>()
  let started = draftId !== null
  let changed = false
  let finished = false
  let status: DraftStatus = 'idle'
  let failure: unknown = null
  let pending: DraftContent | null = null
  let running = Promise.resolve()
  let saveTimer: ReturnType<typeof setTimeout> | undefined
  let leaveTimer: ReturnType<typeof setTimeout> | undefined

  const isLost = () => status === 'taken' || status === 'gone'

  function show(next: DraftStatus) {
    if (next === status) return
    status = next
    for (const listener of listeners) listener()
  }

  function settleOutcome(outcome: DraftOutcome) {
    if (outcome === 'taken' || outcome === 'gone') show(outcome)
    else if (!pending) show('saved')
  }

  async function send(action: 'save' | 'leave') {
    if (finished || isLost()) return
    const content = pending
    if (!content && action === 'save') return
    pending = null
    try {
      let outcome: DraftOutcome = 'saved'
      if (content && !started) {
        outcome = await server.start(id, content, original)
        if (outcome === 'saved') started = true
        if (action === 'leave' && started) outcome = await server.leave(id)
      } else if (started) {
        outcome = await server[action](id, content ?? undefined)
      }
      failure = null
      unsent.delete(id)
      settleOutcome(outcome)
    } catch (error) {
      failure = error
      pending ??= content
      const isOffline = isConnectionError(error)
      if (pending) show(isOffline ? 'offline' : 'refused')
      if (isOffline && action === 'leave') unsent.add(id)
      if (isOffline || action === 'save') schedule(action, retryDelay)
    }
  }

  function enqueue(action: 'save' | 'leave') {
    clearTimeout(saveTimer)
    running = running.then(() => send(action))
    return running
  }

  function schedule(action: 'save' | 'leave', delay: number) {
    clearTimeout(saveTimer)
    if (action === 'leave' && !pending) return
    saveTimer = setTimeout(() => enqueue(action), delay)
  }

  async function beat() {
    if (!started || pending || finished || isLost() || document.hidden) return
    try {
      const outcome = await server.save(id)
      if (!finished && outcome !== 'saved') settleOutcome(outcome)
    } catch {
      return
    }
  }

  function leave() {
    if (finished || isLost() || (!started && !pending)) return
    const left = enqueue('leave').then(() => {
      if (changed && !isLost()) onLeft(status)
    })
    leaving.add(left)
    left.finally(() => leaving.delete(left))
  }

  return {
    id,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    readStatus: () => status,
    change(content: DraftContent) {
      if (!started && !pending && isSameContent(content, original)) return
      changed = true
      pending = content
      schedule('save', saveDelay)
    },
    async settle() {
      await enqueue('save')
      if (status === 'taken' || status === 'gone') throw new LostDraftError(status)
      if (pending) throw failure
      return started ? { draft_id: id } : {}
    },
    finish() {
      finished = true
      clearTimeout(saveTimer)
    },
    async discard() {
      clearTimeout(saveTimer)
      await running
      pending = null
      if (started) settleOutcome(await server.discard(id))
      if (!isLost()) finished = true
    },
    attach() {
      clearTimeout(leaveTimer)
      const saveNow = () => {
        if (document.hidden) enqueue('save')
        else beat()
      }
      const saveBeforeClosing = () => enqueue('save')
      const timer = setInterval(beat, beatDelay)
      document.addEventListener('visibilitychange', saveNow)
      window.addEventListener('pagehide', saveBeforeClosing)
      window.addEventListener('online', saveBeforeClosing)
      return () => {
        clearInterval(timer)
        document.removeEventListener('visibilitychange', saveNow)
        window.removeEventListener('pagehide', saveBeforeClosing)
        window.removeEventListener('online', saveBeforeClosing)
        leaveTimer = setTimeout(leave)
      }
    },
  }
}

export type DraftKeeper = ReturnType<typeof createDraftKeeper>
