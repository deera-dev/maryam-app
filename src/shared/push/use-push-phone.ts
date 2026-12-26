import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { readPhoneState, turnOffPhone, turnOnPhone } from './push-phone'

export function usePhoneState() {
  const client = useClient()
  const { username } = useCurrentStaff()
  return useQuery({
    queryKey: ['push-phone', username],
    queryFn: () => readPhoneState(client),
  })
}

export function usePhoneSwitch() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  return useMutation({
    mutationFn: (isOn: boolean) =>
      isOn ? turnOnPhone(client, brand.id) : turnOffPhone(client),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['push-phone'] }),
  })
}
