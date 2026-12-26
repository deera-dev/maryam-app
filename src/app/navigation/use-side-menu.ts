import { useState } from 'react'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import { useCurrentStaff } from '@/shared/current-staff'

export function useSideMenu() {
  const { username } = useCurrentStaff()
  const key = `maryam-side-menu:${username}`
  const [isFolded, setIsFolded] = useState(() => readFromDevice(key) === 'folded')

  function fold(next: boolean) {
    keepOnDevice(key, next ? 'folded' : null)
    setIsFolded(next)
  }

  return { isFolded, fold }
}
