import { useParams } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { BackLink } from '@/shared/records/role-only'
import { ScreenMessage } from '@/shared/screen-message'
import { NotFoundPage } from '../pages'

export function HistoryPage() {
  return <ScreenMessage title={messages.nav.history} body={messages.soon} />
}

export function TaskPage() {
  const { task } = useParams({ strict: false })
  const title = Object.entries(messages.task).find(([id]) => id === task)?.[1]
  if (!title) return <NotFoundPage />
  return (
    <ScreenMessage
      title={title}
      body={messages.soon}
      back={<BackLink to="/">{messages.nav.home}</BackLink>}
    />
  )
}
