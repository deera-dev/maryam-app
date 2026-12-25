import type { QueryClient } from '@tanstack/react-query'

export function refreshMasters(queryClient: QueryClient) {
  return Promise.all(
    ['locations', 'sizes', 'stores', 'history'].map((key) =>
      queryClient.invalidateQueries({ queryKey: [key] }),
    ),
  )
}
