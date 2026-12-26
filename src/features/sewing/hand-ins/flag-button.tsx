import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { describeError } from '@/shared/error-messages'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { newFault } from '../inspections/inspected-pieces'
import { colorsOf } from './card-colors'
import type { CardLineProps } from './card-line'

const texts = messages.handIns

type FlagButtonProps = Pick<CardLineProps, 'card' | 'mode' | 'onChange'>

export function FlagButton({ card, mode, onChange }: FlagButtonProps) {
  const client = useClient()
  const queryClient = useQueryClient()
  const flagging = useMutation({
    networkMode: 'always',
    mutationFn: () => queryClient.fetchQuery(colorsOf(client, card.id)),
    onSuccess: ({ items }) => {
      const color = items.find(({ remaining }) => remaining > 0)
      onChange({ faults: [newFault(color?.id ?? '', '1')] })
    },
    onError: (error) => toast(describeError(error)),
  })
  const label = mode === 'inspect' ? texts.good : texts.complete

  return (
    <Button
      variant="outline"
      size="sm"
      aria-label={`${label}, ${card.number}`}
      pending={flagging.isPending}
      onClick={() =>
        mode === 'inspect' ? flagging.mutate() : onChange({ isIncomplete: true })
      }
    >
      {label}
    </Button>
  )
}
