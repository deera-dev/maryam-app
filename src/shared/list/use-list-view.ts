import { useState } from 'react'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import { useCurrentStaff } from '@/shared/current-staff'

export function useListView() {
  const { username } = useCurrentStaff()
  const key = `maryam-list-view:${username}`
  const [isTable, setIsTable] = useState(() => readFromDevice(key) === 'table')

  function changeView(next: boolean) {
    keepOnDevice(key, next ? 'table' : null)
    setIsTable(next)
  }

  return { isTable, changeView }
}
