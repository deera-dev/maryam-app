import { type QueryClient, useQueryClient } from '@tanstack/react-query'
import { type AnyRoute, type AnyRouter, useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useCurrentStaff } from '@/shared/current-staff'
import { appPages } from './app-pages'
import { menuSections } from './sections'

const pause = 100

type Connection = { saveData?: boolean; effectiveType?: string }

function savesData() {
  const { connection } = navigator as Navigator & { connection?: Connection }
  return Boolean(connection?.saveData || connection?.effectiveType?.includes('2g'))
}

function nextRoutes(router: AnyRouter, paths: string[]) {
  const routes = Object.values(router.routesById) as AnyRoute[]
  const main = paths.flatMap((path) => routes.filter(({ fullPath }) => fullPath === path))
  const below = paths.flatMap((path) =>
    routes.filter(({ fullPath }) => fullPath.startsWith(`${path}/`)),
  )
  return [...new Set([...main, ...below])]
}

export function loadAhead(router: AnyRouter, queryClient: QueryClient, paths: string[]) {
  if (savesData()) return () => {}
  const waiting = nextRoutes(router, paths)
  const isBusy = () =>
    queryClient.isFetching() > 0 || router.state.status === 'pending' || document.hidden
  let timer = window.setTimeout(loadNext, pause * 10)

  async function loadNext() {
    const next = isBusy() ? undefined : waiting.shift()
    if (next) await router.loadRouteChunk(next)
    if (waiting.length > 0) timer = window.setTimeout(loadNext, pause)
  }

  return () => {
    waiting.length = 0
    window.clearTimeout(timer)
  }
}

export function useLoadAhead() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()

  useEffect(() => {
    const sections = menuSections(brand)
    const pages = sections.flatMap(({ groups }) =>
      groups.flatMap((group) => [...group.pages, ...group.actions]),
    )
    return loadAhead(router, queryClient, [
      ...sections.map(({ to }) => to),
      ...sections.flatMap(({ links }) => links.map(({ to }) => to)),
      '/search',
      '/account',
      ...pages.map((page) => appPages[page].to),
    ])
  }, [router, queryClient, brand])
}
