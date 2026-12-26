import { useMutation } from '@tanstack/react-query'
import { masterDataKeys } from '@/features/master-data/api/queries'
import {
  countSchema,
  savedIdSchema,
  type WageCategory,
} from '@/features/master-data/api/schema'
import { callAction } from '@/shared/lib/bff-action'
import { queryClient } from '@/shared/lib/query-client'
import type { AppError } from '@/shared/types/errors'

function useMasterDataAction<Input extends object>(action: string) {
  return useMutation<{ id: string }, AppError, Input>({
    mutationFn: (input) => callAction('master-data', action, savedIdSchema, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: masterDataKeys.overview })
    },
  })
}

export const useSaveProduct = () =>
  useMasterDataAction<{ id: string; category: WageCategory | null }>('save_product')

export const useSaveCmt = () =>
  useMasterDataAction<{
    id: string | null
    code: string
    name: string
    rates: Record<WageCategory, number>
    isActive: boolean
  }>('save_cmt')

export const useSaveFabric = () =>
  useMasterDataAction<{ id: string; name: string; code: string; isActive: boolean }>(
    'save_fabric',
  )

export const useSaveSize = () =>
  useMasterDataAction<{ id: string | null; name: string; isActive: boolean }>('save_size')

export const useOrderSizes = () =>
  useMutation<{ count: number }, AppError, { ids: string[] }>({
    mutationFn: (input) => callAction('master-data', 'order_sizes', countSchema, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: masterDataKeys.overview })
    },
  })

export const useAddWageRate = () =>
  useMasterDataAction<{ category: WageCategory; amount: number; effectiveFrom: string }>(
    'add_wage_rate',
  )

export const useRemoveWageRate = () =>
  useMasterDataAction<{ kind: 'wage_rate'; id: string }>('remove')
