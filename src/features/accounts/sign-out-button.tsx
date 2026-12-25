import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { useSession } from './session'

export function SignOutButton() {
  const { session, signOut } = useSession()
  if (!session) return null
  return (
    <Button variant="outline" size="sm" onClick={() => signOut()}>
      {messages.account.signOut}
    </Button>
  )
}
