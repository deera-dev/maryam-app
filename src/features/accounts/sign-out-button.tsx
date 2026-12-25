import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { useSession } from './session'

export function SignOutButton() {
  const { signOut } = useSession()
  return (
    <Button variant="outline" onClick={() => signOut()}>
      {messages.account.signOut}
    </Button>
  )
}
