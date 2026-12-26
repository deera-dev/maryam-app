import { useState } from 'react'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import { useCurrentStaff } from '@/shared/current-staff'

export function useListView() {
  const { username } = useCurrentStaff()
  const key = `maryam-list-view:${username}`
  const [isTable, setIsTable] = useState(() => readFromDevice(key) !== 'cards')

  function changeView(next: boolean) {
    keepOnDevice(key, next ? null : 'cards')
    setIsTable(next)
  }

  return { isTable, changeView }
}
