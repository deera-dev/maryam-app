import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  formOptionsSchema,
  numberPreviewSchema,
  printDataSchema,
  workOrderListSchema,
  workOrderSchema,
} from '@/features/work-orders/api/schema'
import type { WorkOrderSort, WorkOrderStatusFilter } from '@/features/work-orders/store'
import { callAction } from '@/shared/lib/bff-action'

export const workOrderKeys = {
  all: ['work-orders'] as const,
  list: (filters: WorkOrderListFilters) =>
    [...workOrderKeys.all, 'list', filters] as const,
  detail: (id: string) => [...workOrderKeys.all, 'detail', id] as const,
  options: ['work-orders', 'form-options'] as const,
  preview: (typed: NumberPreview) => ['work-orders', 'preview', typed] as const,
  print: (id: string) => [...workOrderKeys.all, 'print', id] as const,
}

export interface NumberPreview {
  id?: string
  cutter: string
  fabric: string
  fabricCode: string
}

export interface WorkOrderListFilters {
  status: WorkOrderStatusFilter
  search: string
  fabricId: string | null
  cutterId: string | null
  category: 'S' | 'M' | 'L' | null
  sort?: WorkOrderSort
  page: number
}

export function fetchWorkOrders(filters: WorkOrderListFilters & { pageSize?: number }) {
  return callAction('work-orders', 'list', workOrderListSchema, filters)
}

export function useWorkOrders(filters: WorkOrderListFilters) {
  return useQuery({
    queryKey: workOrderKeys.list(filters),
    queryFn: () => fetchWorkOrders(filters),
    placeholderData: keepPreviousData,
  })
}

export function useWorkOrder(id: string) {
  return useQuery({
    queryKey: workOrderKeys.detail(id),
    queryFn: () => callAction('work-orders', 'get', workOrderSchema, { id }),
  })
}

export function useWorkOrderFormOptions() {
  return useQuery({
    queryKey: workOrderKeys.options,
    queryFn: () => callAction('work-orders', 'form_options', formOptionsSchema),
  })
}

export function useNumberPreview(typed: NumberPreview) {
  return useQuery({
    queryKey: workOrderKeys.preview(typed),
    queryFn: () =>
      callAction('work-orders', 'preview_number', numberPreviewSchema, typed),
    enabled: typed.cutter.trim() !== '' && typed.fabric.trim() !== '',
    placeholderData: keepPreviousData,
    staleTime: 0,
  })
}

export function useWorkOrderPrint(id: string) {
  return useQuery({
    queryKey: workOrderKeys.print(id),
    queryFn: () => callAction('work-orders', 'print', printDataSchema, { id }),
  })
}
