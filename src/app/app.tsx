import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { type RouterHistory, RouterProvider } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Toaster } from 'sonner'
import { SessionProvider } from '@/features/accounts/session'
import { type AppClient, ClientProvider } from '@/lib/supabase'
import { recordError, startErrorLog } from '@/shared/error-log/error-log'
import { messages } from '@/shared/messages'
import { rememberScreen } from '@/shared/report-problem/last-screen'
import { ScreenMessage } from '@/shared/screen-message'
import { createAppRouter } from './router'

type AppProps = { client: AppClient | null; history?: RouterHistory }

export function App({ client, history }: AppProps) {
  if (!client) {
    return (
      <main className="relative isolate min-h-dvh overflow-x-clip px-5 pt-16 lg:px-12">
        <ScreenMessage title={messages.notReady.title} body={messages.notReady.body} />
      </main>
    )
  }
  return <ReadyApp client={client} {...(history ? { history } : {})} />
}

function ReadyApp({ client, history }: AppProps & { client: AppClient }) {
  const [router] = useState(() => createAppRouter(history))
  const [queryClient] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({ onError: recordError }),
        mutationCache: new MutationCache({ onError: recordError }),
        defaultOptions: { queries: { retry: 1 } },
      }),
  )
  useEffect(() => startErrorLog(client), [client])
  useEffect(
    () =>
      router.subscribe('onResolved', ({ toLocation }) =>
        rememberScreen(toLocation.pathname),
      ),
    [router],
  )

  return (
    <ClientProvider value={client}>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <RouterProvider router={router} />
          <Toaster position="top-center" />
        </SessionProvider>
      </QueryClientProvider>
    </ClientProvider>
  )
}
