import { useMutation, useQuery } from '@tanstack/react-query'
import { isDismissed } from './bluetooth'
import {
  canReachThermalPrinter,
  thermalPrinter,
  useThermalPrinterReady,
} from './thermal-printer'

export function useRecalledPrinter() {
  const isReady = useThermalPrinterReady()
  const recalling = useQuery({
    queryKey: ['thermal_printer'],
    queryFn: thermalPrinter.recall,
    enabled: canReachThermalPrinter() && !isReady,
    staleTime: Number.POSITIVE_INFINITY,
  })
  return { isReady, isLoading: recalling.isLoading }
}

export function useChoosing(choose: () => Promise<void>) {
  const choosing = useMutation({ mutationFn: choose })
  const isUnlisted = isDismissed(choosing.error)
  return { ...choosing, isUnlisted, error: isUnlisted ? null : choosing.error }
}
