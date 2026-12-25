import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { FormError } from '@/shared/ui/form-error'
import { type Maker, type SewingCard, setMaker } from './card-requests'
import { describeMaker, MakerField } from './maker-field'

const texts = messages.sewingCard

export function ChangeMaker({ card }: { card: SewingCard }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const change = useMutation({
    mutationFn: ({ worker_id, sewing_workshop_id }: Maker) =>
      setMaker(client, card.id, { worker_id, sewing_workshop_id }),
    onSuccess: () => toast(texts.makerSaved),
    onSettled: () => refreshRecords(queryClient),
  })

  return (
    <div className="flex w-full flex-col gap-2">
      <MakerField
        chosen={card.maker_code ? describeMaker(card.maker_code, card.maker_name) : null}
        onPick={(maker) => change.mutate(maker)}
      />
      <FormError error={change.error} />
    </div>
  )
}
