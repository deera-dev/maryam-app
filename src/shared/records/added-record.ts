import { useQueryClient } from '@tanstack/react-query'
import { useLocation } from '@tanstack/react-router'
import { useEffect } from 'react'

const keyOf = (kind: string) => ['added', kind]

export function useKeepAdded() {
  const queryClient = useQueryClient()
  const { comesBack } = useLocation().state
  return (kind: string, id: string) => {
    if (comesBack) queryClient.setQueryData(keyOf(kind), id)
  }
}

export function useAddedRecord(kind: string, choose: (id: string) => void) {
  const queryClient = useQueryClient()
  useEffect(() => {
    const id = queryClient.getQueryData<string>(keyOf(kind))
    if (!id) return
    queryClient.removeQueries({ queryKey: keyOf(kind), exact: true })
    choose(id)
  }, [queryClient, kind, choose])
}
