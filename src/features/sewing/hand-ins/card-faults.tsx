import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { listReasons } from '@/shared/reject-reasons/reason-queries'
import { RetryMessage } from '@/shared/retry-message'
import { Button } from '@/shared/ui/button'
import { ChoiceChips } from '@/shared/ui/choice-chips'
import { FormField } from '@/shared/ui/form-field'
import { FaultField } from '../inspections/fault-field'
import { newFault } from '../inspections/inspected-pieces'
import { colorsOf } from './card-colors'
import type { CardLineProps } from './card-line'

const texts = messages.handIns
const incomplete = { value: 'incomplete', label: messages.scan.incomplete }

type CardFaultsProps = Pick<CardLineProps, 'card' | 'mode' | 'onChange'>

export function CardFaults({ card, mode, onChange }: CardFaultsProps) {
  const isInspected = mode === 'inspect'
  return (
    <div className="flex flex-col gap-4 pb-2">
      {isInspected && !card.isIncomplete ? (
        <FaultLines card={card} mode={mode} onChange={onChange} />
      ) : null}
      {card.isHandedIn ? null : (
        <ChoiceChips
          label={texts.restComesLater}
          options={[incomplete]}
          chosen={card.isIncomplete ? [incomplete.value] : []}
          hint={
            card.isIncomplete
              ? texts[isInspected ? 'inspectedLater' : 'paidInFull']
              : undefined
          }
          onChange={(values) => onChange({ isIncomplete: values.length > 0, faults: [] })}
        />
      )}
      {card.isIncomplete ? (
        <FormField
          label={messages.sewingCard.incompleteNote}
          autoComplete="off"
          maxLength={500}
          value={card.note}
          onChange={({ target }) => onChange({ note: target.value })}
        />
      ) : null}
    </div>
  )
}

function FaultLines({ card, onChange }: CardFaultsProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const inspection = useQuery(colorsOf(client, card.id))
  const reasons = useQuery({
    queryKey: ['reject_reasons', 'choices', brand.id],
    queryFn: () => listReasons(client, brand.id),
  })
  const failed = [inspection, reasons].find(({ isError, data }) => isError && !data)
  if (failed) {
    return <RetryMessage error={failed.error} onRetry={() => failed.refetch()} />
  }
  const colors = (inspection.data?.items ?? []).filter(({ remaining }) => remaining > 0)
  const { faults } = card

  return (
    <>
      {faults.map((fault, index) => (
        <FaultField
          key={fault.id}
          fault={fault}
          place={index + 1}
          colors={colors}
          reasons={reasons.data ?? []}
          onChange={(next) =>
            onChange({ faults: faults.map((other) => (other === fault ? next : other)) })
          }
          onRemove={() => onChange({ faults: faults.filter((other) => other !== fault) })}
        />
      ))}
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        disabled={colors.length === 0}
        onClick={() =>
          onChange({ faults: [...faults, newFault(colors[0]?.id ?? '', '1')] })
        }
      >
        {messages.inspection.addFault}
      </Button>
    </>
  )
}
