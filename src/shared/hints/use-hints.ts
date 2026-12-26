import { useState } from 'react'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import { useCurrentStaff } from '@/shared/current-staff'
import type { messages } from '@/shared/messages'

export type HintName = keyof typeof messages.hints.texts

export function useHints() {
  const { username } = useCurrentStaff()
  const key = `maryam-hints-read:${username}`
  const [read, setRead] = useState(() => (readFromDevice(key) ?? '').split(','))

  function keep(next: string[]) {
    keepOnDevice(key, next.length > 0 ? next.join(',') : null)
    setRead(next)
  }

  return {
    isRead: (name: HintName) => read.includes(name),
    markRead: (name: HintName) => keep([...read, name].filter(Boolean)),
    showAgain: () => keep([]),
  }
}
