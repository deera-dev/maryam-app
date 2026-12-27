import { useQuery } from '@tanstack/react-query'

export function useGuideBook() {
  return useQuery({
    queryKey: ['guide-book'],
    queryFn: () => import('./guide-book'),
    staleTime: Number.POSITIVE_INFINITY,
  }).data
}
