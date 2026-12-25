import { keepPreviousData, type QueryKey, useInfiniteQuery } from '@tanstack/react-query'

export const pageSize = 30

type RowsOptions<Row extends { id: string | number }> = {
  queryKey: QueryKey
  loadPage: (afterId: Row['id'] | undefined) => Promise<Row[]>
}

export function useRows<Row extends { id: string | number }>({
  queryKey,
  loadPage,
}: RowsOptions<Row>) {
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => loadPage(pageParam as Row['id'] | undefined),
    initialPageParam: undefined as Row['id'] | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.length < pageSize ? undefined : lastPage.at(-1)?.id,
    placeholderData: keepPreviousData,
  })
  const rows = query.data && [
    ...new Map(query.data.pages.flat().map((row) => [row.id, row])).values(),
  ]
  return { ...query, rows }
}
