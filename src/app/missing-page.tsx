import { useQuery } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { areDraftsKept } from '@/shared/drafts/draft-keeper'
import { recordError } from '@/shared/error-log/error-log'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'

type Problem = 'offline' | 'stuck'

const reloadedKey = 'maryam-reloaded-at'
const shortestPause = 30_000

async function isAppReached() {
  try {
    return (await fetch('/', { method: 'HEAD', cache: 'no-store' })).ok
  } catch {
    return false
  }
}

function reloadApp() {
  sessionStorage.setItem(reloadedKey, String(Date.now()))
  window.location.reload()
}

async function openNewVersion(error: Error): Promise<Problem> {
  if (!(await isAppReached()) || !(await areDraftsKept())) return 'offline'
  if (Date.now() - Number(sessionStorage.getItem(reloadedKey)) < shortestPause) {
    recordError(new Error('A page is still missing after a reload', { cause: error }))
    return 'stuck'
  }
  reloadApp()
  return new Promise(() => {})
}

export function MissingPage({ error }: { error: Error }) {
  const router = useRouter()
  const { data: problem, isFetching } = useQuery({
    queryKey: ['missing-page', error.message],
    queryFn: () => openNewVersion(error),
    networkMode: 'always',
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })

  useEffect(() => {
    const openAgain = () => router.invalidate()
    window.addEventListener('online', openAgain)
    return () => window.removeEventListener('online', openAgain)
  }, [router])

  if (problem === undefined || isFetching) return <LoadingPage />
  return problem === 'offline' ? (
    <ScreenMessage title={messages.error.offline}>
      <Button onClick={() => router.invalidate()}>{messages.error.retry}</Button>
    </ScreenMessage>
  ) : (
    <ScreenMessage title={messages.error.pageMissing}>
      <Button onClick={reloadApp}>{messages.error.reload}</Button>
    </ScreenMessage>
  )
}
