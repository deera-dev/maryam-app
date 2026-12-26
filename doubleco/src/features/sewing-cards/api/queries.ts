import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  boardSchema,
  cardListSchema,
  printDataSchema,
  rejectReasonsSchema,
  scannedCardSchema,
  scanOptionsSchema,
} from '@/features/sewing-cards/api/schema'
import type { CardStatusFilter } from '@/features/sewing-cards/store'
import { callAction } from '@/shared/lib/bff-action'

export interface CardListFilters {
  status: CardStatusFilter
  search: string
  workOrderId: string | null
  submittedOn?: string | null
  needsInspection?: boolean
  tailorId?: string | null
  page?: number
  pageSize?: number
}

export const sewingCardKeys = {
  all: ['sewing-cards'] as const,
  board: ['sewing-cards', 'board'] as const,
  list: (filters: CardListFilters) => ['sewing-cards', 'list', filters] as const,
  print: (numbers: string[]) => ['sewing-cards', 'print', numbers] as const,
  scanOptions: ['sewing-cards', 'scan-options'] as const,
  rejectReasons: ['sewing-cards', 'reject-reasons'] as const,
  scanned: (number: string) => ['sewing-cards', 'scanned', number] as const,
}

export function useCuttingBoard() {
  return useQuery({
    queryKey: sewingCardKeys.board,
    queryFn: () => callAction('sewing-cards', 'board', boardSchema),
  })
}

export function fetchSewingCards(filters: CardListFilters) {
  return callAction('sewing-cards', 'list', cardListSchema, filters)
}

export function useSewingCards(filters: CardListFilters) {
  return useQuery({
    queryKey: sewingCardKeys.list(filters),
    queryFn: () => fetchSewingCards(filters),
    placeholderData: keepPreviousData,
  })
}

export function useRejectReasons() {
  return useQuery({
    queryKey: sewingCardKeys.rejectReasons,
    queryFn: () => callAction('master-data', 'reject_reasons', rejectReasonsSchema),
    staleTime: 5 * 60 * 1000,
  })
}

export function useCardPrint(numbers: string[]) {
  return useQuery({
    queryKey: sewingCardKeys.print(numbers),
    queryFn: () => callAction('sewing-cards', 'print', printDataSchema, { numbers }),
    enabled: numbers.length > 0,
  })
}

export function useScanOptions() {
  return useQuery({
    queryKey: sewingCardKeys.scanOptions,
    queryFn: () => callAction('sewing-cards', 'scan_options', scanOptionsSchema),
    staleTime: 5 * 60 * 1000,
  })
}

export function useScannedCard(number: string | null) {
  return useQuery({
    queryKey: sewingCardKeys.scanned(number ?? ''),
    queryFn: () => callAction('sewing-cards', 'lookup', scannedCardSchema, { number }),
    enabled: number !== null,
    staleTime: 0,
    retry: false,
  })
}
