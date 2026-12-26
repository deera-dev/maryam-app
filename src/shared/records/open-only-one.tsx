import { useQuery } from '@tanstack/react-query'
import { type LinkProps, Navigate } from '@tanstack/react-router'
import { LoadingPage } from '@/shared/loading'

type Page = Pick<LinkProps, 'to' | 'params' | 'search'>

type OpenOnlyOneProps = {
  queryKey: string[]
  findIds: () => Promise<string[]>
  one: (id: string) => Page
  all: Page
}

export function OpenOnlyOne({ queryKey, findIds, one, all }: OpenOnlyOneProps) {
  const found = useQuery({ queryKey, queryFn: findIds, gcTime: 0 })
  if (found.isFetching) return <LoadingPage />
  const [only, ...others] = found.data ?? []
  return <Navigate {...(only && others.length === 0 ? one(only) : all)} replace />
}
