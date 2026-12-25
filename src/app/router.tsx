import {
  createRootRoute,
  createRoute,
  createRouter,
  type RouterHistory,
} from '@tanstack/react-router'
import { AdaMasalah, Beranda, TidakAda } from './halaman'
import { TataLetak } from './tata-letak'

const akar = createRootRoute({ component: TataLetak })

const beranda = createRoute({
  getParentRoute: () => akar,
  path: '/',
  component: Beranda,
})

const pohon = akar.addChildren([beranda])

export function buatRouter(history?: RouterHistory) {
  return createRouter({
    routeTree: pohon,
    defaultNotFoundComponent: TidakAda,
    defaultErrorComponent: AdaMasalah,
    scrollRestoration: true,
    ...(history ? { history } : {}),
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof buatRouter>
  }
}
