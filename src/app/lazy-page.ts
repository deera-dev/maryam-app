import { lazyRouteComponent } from '@tanstack/react-router'

const missingFile =
  /dynamically imported module|importing a module script|valid javascript mime type|unable to preload css/i

export class MissingPageError extends Error {
  override name = 'MissingPageError'
  code = 'page_missing'
}

function explainFailure(error: unknown): never {
  const message = error instanceof Error ? error.message : String(error)
  if (missingFile.test(message)) {
    throw new MissingPageError(`Page file is missing: ${message}`, { cause: error })
  }
  throw error
}

export const lazyPage: typeof lazyRouteComponent = (loadPage, name) =>
  lazyRouteComponent(() => loadPage().catch(explainFailure), name)
