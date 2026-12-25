import { useClient } from '@/lib/supabase'
import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { VoidRecord } from '@/shared/records/void-record'
import { type InspectionRound, voidInspection } from './inspection-requests'

const texts = messages.inspection

function describeLine({ outcome, reason, quantity }: InspectionRound['lines'][number]) {
  const amount = `${texts.outcomes[outcome]} ${formatNumber(quantity)}`
  return reason ? `${amount} (${reason})` : amount
}

type InspectionRoundsProps = { rounds: InspectionRound[]; canVoid: boolean }

export function InspectionRounds({ rounds, canVoid }: InspectionRoundsProps) {
  const client = useClient()
  const latest = rounds.at(-1)
  if (!latest) return null

  return (
    <>
      <ol aria-label={texts.rounds} className="flex flex-col gap-3">
        {rounds.map((round) => (
          <li key={round.id} className="flex flex-col gap-1 rounded-card bg-wash p-4">
            <span className="font-bold">
              {[
                texts.round.replace('{place}', String(round.round)),
                formatDay(round.inspected_on),
                round.created_by_name,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
            <span className="break-words">
              {round.lines.map(describeLine).join(' · ')}
            </span>
            {round.note ? <span className="break-words">{round.note}</span> : null}
            {round.deduction ? (
              <span className="text-muted-foreground">
                {texts.deduction
                  .replace('{amount}', formatRupiah(round.deduction.amount))
                  .replace(
                    '{decision}',
                    messages.deduction.decisions[round.deduction.decision].toLowerCase(),
                  )}
              </span>
            ) : null}
          </li>
        ))}
      </ol>
      {canVoid ? (
        <VoidRecord
          name="void-inspection"
          title={texts.void}
          body={texts.voidBody}
          ownVoidUntil={null}
          change={(reason) => voidInspection(client, latest.id, reason)}
        />
      ) : null}
    </>
  )
}
