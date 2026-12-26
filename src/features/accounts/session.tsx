import type { Session } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useClient } from '@/lib/supabase'
import { turnOffPhone } from '@/shared/push/push-phone'
import { forgetActivity } from './idle'

type SignInNotice = 'idle'

type SessionState = {
  session: Session | null | undefined
  notice: SignInNotice | null
  signOut: (notice?: SignInNotice) => Promise<void>
}

const SessionContext = createContext<SessionState | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>()
  const [notice, setNotice] = useState<SignInNotice | null>(null)

  useEffect(() => {
    const { data } = client.auth.onAuthStateChange((_event, current) => {
      setSession(current)
      if (current) {
        setNotice(null)
        return
      }
      forgetActivity()
      queryClient.clear()
    })
    return () => data.subscription.unsubscribe()
  }, [client, queryClient])

  const signOut = useCallback(
    async (nextNotice?: SignInNotice) => {
      setNotice(nextNotice ?? null)
      if (!nextNotice) await turnOffPhone(client).catch(() => null)
      await client.auth.signOut({ scope: 'local' })
    },
    [client],
  )

  const state = useMemo(() => ({ session, notice, signOut }), [session, notice, signOut])
  return <SessionContext.Provider value={state}>{children}</SessionContext.Provider>
}

export function useSession() {
  const state = useContext(SessionContext)
  if (!state) throw new Error('useSession needs a SessionProvider')
  return state
}
