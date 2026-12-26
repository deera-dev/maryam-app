import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { RecordStamps } from '@/shared/records/record-stamps'
import { VoidRecord } from '@/shared/records/void-record'
import { Button } from '@/shared/ui/button'
import { type SewingCard, voidCard } from './card-requests'
import { CorrectCount } from './correct-count'
import { HandInHere } from './hand-in-here'
import { CardInspection } from './inspections/card-inspection'
import { describeMaker } from './maker-field'
import { sewingStaff } from './sewing-roles'

const texts = messages.sewingCard

function listFacts(card: SewingCard): [string, string | null][] {
  const colors = card.colors.map(
    ({ name, quantity }) => `${name} ${formatNumber(quantity)}`,
  )
  return [
    [texts.maker, describeMaker(card.maker_code, card.maker_name)],
    [messages.size.title, card.size_name],
    [messages.color.title, colors.join(', ')],
    [messages.cutter.title, card.cutter_name],
    [texts.takenOn, formatDay(card.taken_on)],
    [texts.handedInOn, card.handed_in_on && formatDay(card.handed_in_on)],
    [texts.handedInBy, card.handed_in_by_name],
    [texts.incompleteNote, card.incomplete_note],
    [texts.completedOn, card.completed_on && formatDay(card.completed_on)],
    [texts.wage, formatRupiah(card.wage_rate)],
  ]
}

export function CardContent({ card }: { card: SewingCard }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const canEdit = holdsRole(brand, sewingStaff) && card.voided_at === null
  const isToInspect = card.handed_in_on !== null && card.completed_on === null

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <p className="font-bold text-2xl">
        {messages.cutting.pieces.replace('{amount}', formatNumber(card.quantity))}
      </p>
      {canEdit && !card.handed_in_on ? <HandInHere card={card} /> : null}
      {isToInspect ? <CardInspection card={card} /> : null}
      <dl className="panel grid grid-cols-2 gap-x-4 gap-y-3 p-4">
        {listFacts(card)
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="break-words font-semibold">{value}</dd>
            </div>
          ))}
      </dl>
      <RecordStamps record={card} />
      {canEdit ? (
        <>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <Link to="/print/sewing-cards" search={{ card: card.id }}>
                {card.print_count > 0 ? texts.printAgain : texts.print}
              </Link>
            </Button>
            <CorrectCount card={card} />
          </div>
          {card.handed_in_on === null ? (
            <VoidRecord
              name="void-card"
              title={texts.void}
              body={texts.voidBody}
              ownVoidUntil={null}
              change={(reason) => voidCard(client, card.id, reason)}
            />
          ) : null}
        </>
      ) : null}
      {card.completed_on ? <CardInspection card={card} /> : null}
    </div>
  )
}
