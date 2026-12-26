import { type RefObject, useRef } from 'react'
import type { CodeReader } from './hand-ins/hand-ins-form'

const outOfView = 4000

export function useScannedCodes(reader: RefObject<CodeReader | null>) {
  const lastSeen = useRef(new Map<string, number>())

  return function read(text: string) {
    const seenAt = lastSeen.current.get(text)
    const isStillThere = seenAt !== undefined && Date.now() - seenAt < outOfView
    if (!isStillThere && !reader.current) return
    lastSeen.current.set(text, Date.now())
    if (!isStillThere) reader.current?.(text)
  }
}
