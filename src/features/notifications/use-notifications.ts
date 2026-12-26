import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { countUnread, readNotifications } from './notification-requests'

const twoMinutes = 2 * 60 * 1000

export function useUnreadCount() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery({
    queryKey: ['notifications', 'unread', brand.id],
    queryFn: () => countUnread(client, brand.id),
    refetchInterval: twoMinutes,
  })
}

export function useReadNotifications() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  return useMutation({
    mutationFn: (id?: string) => readNotifications(client, brand.id, id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })
}

export function usePhoneMessages() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  useEffect(() => {
    const workers = navigator.serviceWorker
    if (!workers) return
    const receive = ({ data, ports }: MessageEvent) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      if (data?.kind !== 'open') return
      ports[0]?.postMessage('opened')
      navigate({ href: String(data.path) })
    }
    workers.addEventListener('message', receive)
    return () => workers.removeEventListener('message', receive)
  }, [navigate, queryClient])
}
