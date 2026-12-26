import { useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams, useRouter } from '@tanstack/react-router'
import { useCallback, useEffect, useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { Loading } from '@/shared/loading'
import { RetryPage } from '@/shared/retry-message'
import { pageOf } from './notification-page-link'
import { getNotification, readNotifications } from './notification-requests'

export function OpenNotificationPage() {
  const { notificationId = '' } = useParams({ strict: false })
  const { error, open } = useOpenNotification(notificationId)

  useEffect(() => {
    open()
  }, [open])

  return error ? <RetryPage error={error} onRetry={open} /> : <Loading />
}

function useOpenNotification(id: string) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { history } = useRouter()
  const { brand } = useCurrentStaff()
  const [error, setError] = useState<unknown>(null)

  const open = useCallback(async () => {
    setError(null)
    try {
      const notice = await getNotification(client, brand.id, id)
      await readNotifications(client, brand.id, id)
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      const page = notice && pageOf(notice)
      const isFirstPage = !history.canGoBack()
      if (!page || isFirstPage) await navigate({ to: '/notifications', replace: true })
      if (page) await navigate({ ...page, replace: !isFirstPage })
    } catch (failure) {
      setError(failure)
    }
  }, [client, queryClient, navigate, history, brand.id, id])

  return { error, open }
}
