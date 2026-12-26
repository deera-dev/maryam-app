import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { ClientProvider, createAppClient } from '@/lib/supabase'
import { CurrentStaffProvider, type StaffRole } from '@/shared/current-staff'
import { productionAnswers } from '../../../tests/fake-production'
import { fakeSupabase, sampleBrand, serverAddress } from '../../../tests/fake-supabase'
import { StageOverview } from './stage-overview'

function openOverview(role: StaffRole) {
  const server = fakeSupabase({ answers: { ...productionAnswers } })
  const client = createAppClient({
    VITE_SUPABASE_URL: serverAddress(),
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
  })
  const staff = { id: 'staff', username: 'rina', brand: sampleBrand({ roles: [role] }) }
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <CurrentStaffProvider value={staff}>
          <p>Beranda</p>
          <StageOverview />
        </CurrentStaffProvider>
      ),
    }),
    history: createMemoryHistory(),
  })
  render(
    <ClientProvider value={client}>
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={router as never} />
      </QueryClientProvider>
    </ClientProvider>,
  )
  return server
}

it('opens the codes of each stage from the totals', async () => {
  openOverview('admin')
  const store = await screen.findByRole('link', { name: '1.200 Di toko 1 kode' })
  expect(store).toHaveAttribute('href', '/production?status=in_store')
  expect(
    screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('aria-label') ?? link.textContent),
  ).toEqual([
    '120 Belum ada kartu 2 kode',
    '0 Di penjahit 0 kode',
    '0 Belum diperiksa 0 kode',
    '100 Di finishing 2 kode',
    '0 Di gudang 0 kode',
    '1.200 Di toko 1 kode',
  ])
})

it('asks nothing for who may not see the stages', async () => {
  const server = openOverview('cashier')
  await screen.findByText('Beranda')
  expect(server.sent('/rest/v1/rpc/count_production_stages')).toHaveLength(0)
  expect(screen.queryByRole('link')).not.toBeInTheDocument()
})
