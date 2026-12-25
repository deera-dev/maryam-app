import { createRootRoute, createRoute } from '@tanstack/react-router'
import { AccountGate } from '@/features/accounts/account-gate'
import { Layout } from './layout'
import { AppShell } from './navigation/app-shell'

export const rootRoute = createRootRoute({ component: Layout })

export const signedInRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'signed-in',
  component: AccountGate,
})

export const shellRoute = createRoute({
  getParentRoute: () => signedInRoute,
  id: 'shell',
  component: AppShell,
})
