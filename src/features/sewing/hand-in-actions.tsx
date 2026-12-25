import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { VoidRecord } from '@/shared/records/void-record'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { completeCard, type SewingCard, undoHandIn } from './card-requests'

const texts = messages.sewingCard

type HandInActionsProps = { card: SewingCard; canUndo: boolean }

export function HandInActions({ card, canUndo }: HandInActionsProps) {
  const client = useClient()
  const queryClient = useQueryClient()
  const completing = useMutation({
    mutationFn: () => completeCard(client, card.id),
    onSuccess: () => toast(texts.completed),
    onSettled: () => refreshRecords(queryClient),
  })

  return (
    <div className="flex flex-col items-start gap-3">
      {card.status === 'incomplete' ? (
        <Button pending={completing.isPending} onClick={() => completing.mutate()}>
          {texts.complete}
        </Button>
      ) : null}
      <FormError error={completing.error} />
      {canUndo ? (
        <VoidRecord
          name="undo-hand-in"
          title={texts.undo}
          body={texts.undoBody}
          ownVoidUntil={null}
          change={(reason) => undoHandIn(client, card.id, reason)}
        />
      ) : null}
    </div>
  )
}
