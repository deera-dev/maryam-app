import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { type RouterHistory, RouterProvider } from '@tanstack/react-router'
import { useState } from 'react'
import { Toaster } from 'sonner'
import { SessionProvider } from '@/features/accounts/session'
import { type AppClient, ClientProvider } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'
import { createAppRouter } from './router'

type AppProps = { client: AppClient | null; history?: RouterHistory }

export function App({ client, history }: AppProps) {
  if (!client) {
    return (
      <main className="px-4">
        <ScreenMessage title={messages.notReady.title} body={messages.notReady.body} />
      </main>
    )
  }
  return <ReadyApp client={client} {...(history ? { history } : {})} />
}

function ReadyApp({ client, history }: AppProps & { client: AppClient }) {
  const [router] = useState(() => createAppRouter(history))
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }),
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
