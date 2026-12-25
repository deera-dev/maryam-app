import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { lazyPage } from './lazy-page'
import { ErrorPage } from './pages'

const reload = vi.fn()
const isReached = vi.fn()
const loadPage = vi.fn()
const page = { ExamplePage: () => <h1>Contoh</h1> }

beforeEach(() => {
  vi.stubGlobal('location', { ...window.location, reload })
  vi.stubGlobal('fetch', isReached)
  isReached.mockResolvedValue({ ok: true })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetAllMocks()
  sessionStorage.clear()
})

function openPage() {
  const rootRoute = createRootRoute()
  const pageRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: lazyPage<typeof page, 'ExamplePage'>(loadPage, 'ExamplePage'),
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([pageRoute]),
    defaultErrorComponent: ErrorPage,
    history: createMemoryHistory(),
  })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

it.each([
  'Failed to fetch dynamically imported module: https://example.com/assets/page.js',
  'error loading dynamically imported module: https://example.com/assets/page.js',
  'Importing a module script failed.',
  "'text/html' is not a valid JavaScript MIME type.",
])('opens the new version by itself when a page is gone: %s', async (message) => {
  loadPage.mockRejectedValue(new TypeError(message))
  openPage()
  await waitFor(() => expect(reload).toHaveBeenCalledOnce())
})

it('asks to reload when the page is still gone after a reload', async () => {
  sessionStorage.setItem('maryam-reloaded-at', String(Date.now()))
  loadPage.mockRejectedValue(new TypeError('Importing a module script failed.'))
  const user = openPage()
  expect(
    await screen.findByRole('heading', { name: /^Aplikasinya baru diperbarui/ }),
  ).toBeVisible()
  expect(reload).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button', { name: 'Muat ulang' }))
  expect(reload).toHaveBeenCalledOnce()
})

it('keeps the app open without internet and goes on afterwards', async () => {
  isReached.mockRejectedValue(new TypeError('Failed to fetch'))
  loadPage.mockRejectedValue(
    new TypeError('Failed to fetch dynamically imported module: /assets/page.js'),
  )
  const user = openPage()
  expect(await screen.findByRole('heading', { name: /^Internet putus/ })).toBeVisible()
  loadPage.mockResolvedValue(page)
  await user.click(screen.getByRole('button', { name: 'Coba lagi' }))
  expect(await screen.findByRole('heading', { name: 'Contoh' })).toBeVisible()
  expect(reload).not.toHaveBeenCalled()
})

it('leaves other errors to the usual error page', async () => {
  loadPage.mockRejectedValue(new Error('example'))
  openPage()
  expect(await screen.findByRole('heading', { name: /^Ada yang tidak/ })).toBeVisible()
  expect(reload).not.toHaveBeenCalled()
})
