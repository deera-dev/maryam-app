import { useMutation } from '@tanstack/react-query'
import { type LoginFormValues, sessionTokensSchema } from '@/features/auth/api/schema'
import { sessionKeys } from '@/features/auth/api/session'
import { clearSessionClock, startSessionClock } from '@/features/auth/lib/session-expiry'
import { appErrorOf } from '@/server/rejection'
import { callFunction } from '@/shared/lib/edge-function'
import { queryClient } from '@/shared/lib/query-client'
import { supabase } from '@/shared/lib/supabase'
import type { AppError } from '@/shared/types/errors'

export function useSignIn() {
  return useMutation<void, AppError, LoginFormValues>({
    mutationFn: async ({ username, password, remember }) => {
      try {
        const answer = await callFunction('sign-in', { username, password })
        const tokens = sessionTokensSchema.parse(answer)
        const { data, error } = await supabase.auth.setSession(tokens)
        if (error) throw error
        queryClient.clear()
        startSessionClock(remember)
        queryClient.setQueryData(sessionKeys.session, data.session)
      } catch (error) {
        throw appErrorOf(error)
      }
    },
  })
}

export function useSignOut() {
  return useMutation<void, AppError>({
    mutationFn: async () => {
      await supabase.auth.signOut({ scope: 'local' })
      clearSessionClock()
      queryClient.clear()
    },
  })
}
