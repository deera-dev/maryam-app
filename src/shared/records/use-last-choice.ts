import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import { useCurrentStaff } from '@/shared/current-staff'

type Choice = { value: string }

export function useLastChoice(field: string) {
  const { username, brand } = useCurrentStaff()
  const key = `maryam-last:${username}:${brand.id}:${field}`

  return {
    keepChoice: (value: string) => keepOnDevice(key, value),
    likelyChoice(choices: Choice[]) {
      const last = readFromDevice(key)
      const [only, ...others] = choices
      if (choices.some(({ value }) => value === last)) return last ?? ''
      return only && others.length === 0 ? only.value : ''
    },
  }
}
