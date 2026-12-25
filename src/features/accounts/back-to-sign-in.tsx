import { messages } from '@/shared/messages'
import { BackLink } from '@/shared/records/role-only'

export function BackToSignIn() {
  return <BackLink to="/sign-in">{messages.signIn.title}</BackLink>
}
