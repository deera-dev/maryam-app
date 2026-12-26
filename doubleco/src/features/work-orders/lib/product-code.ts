import { normalizeLabel } from '@/shared/lib/labels'

export function cutterInitial(cutter: string): string {
  return normalizeLabel(cutter).match(/[A-Z0-9]/)?.[0] ?? ''
}

export function fabricCodeOf(productCode: string): string {
  return productCode.match(/-([A-Z]{3})(?:_\d+)?$/)?.[1] ?? ''
}
