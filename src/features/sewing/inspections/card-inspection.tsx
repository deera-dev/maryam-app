import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { listReasons } from '@/shared/reject-reasons/reason-queries'
import { RetryMessage } from '@/shared/retry-message'
import type { SewingCard } from '../card-requests'
import { HandInActions } from '../hand-in-actions'
import { sewingStaff } from '../sewing-roles'
import { InspectionForm } from './inspection-form'
import { getCardInspection } from './inspection-requests'
import { InspectionRounds } from './inspection-rounds'

const texts = messages.inspection

type CardInspectionProps = { card: SewingCard; onFinished?: () => void }

export function CardInspection({ card, onFinished }: CardInspectionProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const canEdit = holdsRole(brand, sewingStaff)
  const inspection = useQuery({
    queryKey: ['sewing_cards', 'inspection', card.id],
    queryFn: () => getCardInspection(client, card.id),
  })
  const reasons = useQuery({
    queryKey: ['reject_reasons', 'choices', brand.id],
    queryFn: () => listReasons(client, brand.id),
  })
  const failed = [inspection, reasons].find(({ isError, data }) => isError && !data)

  if (failed) {
    return <RetryMessage error={failed.error} onRetry={() => failed.refetch()} />
  }
  if (!inspection.data || !reasons.data || !card.handed_in_on) return <Loading />

  const { items, rounds } = inspection.data
  const isDone = items.every(({ remaining }) => remaining === 0)
  return (
    <section aria-label={texts.title} className="flex flex-col gap-4">
      <h2 className="title text-2xl">{texts.title}</h2>
      <InspectionRounds rounds={rounds} canVoid={canEdit} />
      {isDone ? <p>{texts.done}</p> : null}
      {canEdit && !isDone ? (
        <InspectionForm
          key={rounds.length}
          cardId={card.id}
          handedInOn={card.handed_in_on}
          colors={items}
          reasons={reasons.data}
          onFinished={onFinished}
        />
      ) : null}
      {canEdit ? <HandInActions card={card} canUndo={rounds.length === 0} /> : null}
    </section>
  )
}
