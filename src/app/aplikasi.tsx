import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { type RouterHistory, RouterProvider } from '@tanstack/react-router'
import { useState } from 'react'
import type { Env } from '@/lib/env'
import { PesanLayar } from '@/shared/pesan-layar'
import { teks } from '@/shared/teks'
import { buatRouter } from './router'

type AplikasiProps = { env: Env | null; history?: RouterHistory }

export function Aplikasi({ env, history }: AplikasiProps) {
  const [router] = useState(() => buatRouter(history))
  const [queryClient] = useState(() => new QueryClient())

  if (!env) {
    return (
      <main className="px-4">
        <PesanLayar judul={teks.belumSiap.judul} isi={teks.belumSiap.isi} />
      </main>
    )
  }

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}
