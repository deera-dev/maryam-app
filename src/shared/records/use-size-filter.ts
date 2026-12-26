import { messages } from '@/shared/messages'
import { useSizes } from './use-sizes'

export function useSizeFilter() {
  const sizes = useSizes()
  return {
    id: 'sizes' as const,
    label: messages.size.title,
    options: (sizes.data ?? []).map(({ id, name }) => ({ value: id, label: name })),
  }
}
