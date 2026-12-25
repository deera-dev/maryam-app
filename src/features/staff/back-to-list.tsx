import { messages } from '@/shared/messages'
import { BackLink } from '@/shared/records/role-only'

export function BackToList() {
  return <BackLink to="/staff">{messages.staff.title}</BackLink>
}
