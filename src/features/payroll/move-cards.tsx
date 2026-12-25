import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { ChoiceChips } from '@/shared/ui/choice-chips'
import { FormError } from '@/shared/ui/form-error'
import { Sheet } from '@/shared/ui/sheet'
import { moveCards } from './move-requests'
import { moveWeek, thisPayday } from './payday'
import type { PayItem } from './payroll-requests'
import { usePayItems } from './use-pay-items'

const texts = messages.payroll

type MoveCardsProps = { workerId: string; payday: string }

export function MoveCards(props: MoveCardsProps) {
  const items = usePayItems(props)
  const cards = items.data?.filter(({ kind }) => kind === 'card') ?? []
  if (cards.length === 0) return null
  return (
    <Sheet
      name="move-cards"
      title={texts.moveCards}
      trigger={
        <Button variant="outline" size="sm">
          {texts.moveCards}
        </Button>
      }
    >
      {(close) => <MoveForm cards={cards} payday={props.payday} onMoved={close} />}
    </Sheet>
  )
}

type MoveFormProps = { cards: PayItem[]; payday: string; onMoved: () => void }

function MoveForm({ cards, payday, onMoved }: MoveFormProps) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const [chosen, setChosen] = useState<string[]>([])
  const targets = [-1, 1]
    .map((weeks) => moveWeek(payday, weeks))
    .filter((target) => target <= thisPayday())
  const moving = useMutation({
    mutationFn: (target: string) =>
      moveCards(client, {
        brand_id: brand.id,
        sewing_card_ids: chosen,
        pays_on: target,
      }),
    onSuccess: (_, target) => {
      onMoved()
      toast(
        texts.cardsMoved
          .replace('{amount}', formatNumber(chosen.length))
          .replace('{date}', formatDay(target)),
        {
          action: {
            label: texts.openWeek,
            onClick: () =>
              navigate({ to: '/payroll/$payday', params: { payday: target } }),
          },
        },
      )
    },
    onSettled: () => refreshRecords(queryClient),
  })

  return (
    <div className="flex flex-col gap-5">
      <p>{texts.moveCardsBody}</p>
      <ChoiceChips
        label={messages.sewingCard.title}
        options={cards.map(({ id, title, detail }) => ({
          value: id,
          label: [title, detail].filter(Boolean).join(' · '),
        }))}
        chosen={chosen}
        onChange={setChosen}
      />
      {chosen.length < cards.length ? (
        <Button
          variant="link"
          size="inline"
          className="self-start"
          onClick={() => setChosen(cards.map(({ id }) => id))}
        >
          {texts.allCards}
        </Button>
      ) : null}
      <FormError error={moving.error} />
      {targets.map((target) => (
        <Button
          key={target}
          variant="outline"
          disabled={chosen.length === 0}
          pending={moving.isPending && moving.variables === target}
          onClick={() => moving.mutate(target)}
        >
          {texts.moveTo.replace('{date}', formatDay(target))}
        </Button>
      ))}
    </div>
  )
}
