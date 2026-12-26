import { useMutation } from '@tanstack/react-query'
import { workOrderKeys } from '@/features/work-orders/api/queries'
import { countSchema, savedIdSchema } from '@/features/work-orders/api/schema'
import { callAction } from '@/shared/lib/bff-action'
import { queryClient } from '@/shared/lib/query-client'
import type { AppError } from '@/shared/types/errors'

export interface WorkOrderPayload {
  orderedOn: string
  category: 'S' | 'M' | 'L' | null
  fabric: string
  fabricCode: string | null
  cutter: string
  pattern: string | null
  combination: string | null
  changeStatus: 'changed' | 'follow_sample'
  changeNotes: string | null
  additionalInfo: string | null
  sizes: string[]
}

function useWorkOrderAction<Input extends object, Output>(
  run: (input: Input) => Promise<Output>,
) {
  return useMutation<Output, AppError, Input>({
    mutationFn: run,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: workOrderKeys.all })
    },
  })
}

export const useCreateWorkOrder = () =>
  useWorkOrderAction((input: WorkOrderPayload) =>
    callAction('work-orders', 'create', savedIdSchema, input),
  )

export const useUpdateWorkOrder = () =>
  useWorkOrderAction((input: WorkOrderPayload & { id: string }) =>
    callAction('work-orders', 'update', savedIdSchema, input),
  )

export const useSetWorkOrderWageRate = () =>
  useWorkOrderAction((input: { id: string; rate: number | null }) =>
    callAction('work-orders', 'set_wage_rate', countSchema, input),
  )

export const useCancelWorkOrder = () =>
  useWorkOrderAction((input: { id: string; reason: string }) =>
    callAction('work-orders', 'cancel', savedIdSchema, input),
  )

export const useDeleteWorkOrder = () =>
  useWorkOrderAction((input: { id: string; reason: string }) =>
    callAction('work-orders', 'delete', savedIdSchema, input),
  )

export const useUploadWorkOrderPhoto = () =>
  useWorkOrderAction((input: { id: string; file: File }) =>
    callAction('work-orders', 'set_photo', savedIdSchema, input),
  )

export const useRemoveWorkOrderPhoto = () =>
  useWorkOrderAction((input: { id: string }) =>
    callAction('work-orders', 'remove_photo', savedIdSchema, input),
  )

/** Deletes the WO with its cards, so every list (cards, payroll) refreshes, not only WOs. */
export const useForceDeleteWorkOrder = () =>
  useMutation<{ id: string }, AppError, { id: string; reason: string }>({
    mutationFn: (input) =>
      callAction('work-orders', 'force_delete', savedIdSchema, input),
    onSuccess: () => {
      void queryClient.invalidateQueries()
    },
  })
