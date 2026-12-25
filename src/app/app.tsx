import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { type RouterHistory, RouterProvider } from '@tanstack/react-router'
import { useState } from 'react'
import type { Env } from '@/lib/env'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'
import { createAppRouter } from './router'

type AppProps = { env: Env | null; history?: RouterHistory }

export function App({ env, history }: AppProps) {
  const [router] = useState(() => createAppRouter(history))
  const [queryClient] = useState(() => new QueryClient())

  if (!env) {
    return (
      <main className="px-4">
        <ScreenMessage title={messages.notReady.title} body={messages.notReady.body} />
      </main>
    )
  }

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}
