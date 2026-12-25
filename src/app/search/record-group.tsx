import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'
import { recordPlaces } from './record-places'
import { ResultGroup, ResultIcon, resultRowClasses } from './result-group'
import {
  type FoundRecord,
  type RecordGroup as Group,
  type SearchKind,
  searchEverything,
} from './search-requests'

const texts = messages.search
const shortCodes: SearchKind[] = [
  'worker',
  'cash_advance',
  'sewing_workshop',
  'cutter',
  'supply',
]

function describeRecord({ kind, code, detail, happened_on }: FoundRecord) {
  return [
    code && (shortCodes.includes(kind) ? texts.codeIs.replace('{code}', code) : code),
    detail && (kind === 'delivery_note' ? texts.from.replace('{name}', detail) : detail),
    happened_on && formatDay(happened_on),
  ]
    .filter(Boolean)
    .join(' · ')
}

const stateLabels = {
  archived: messages.settings.status.archived,
  voided: messages.transactionStatus.voided,
  closed: messages.staff.status.closed,
}

function RecordLink({ record }: { record: FoundRecord }) {
  const { icon, link } = recordPlaces[record.kind]
  const detail = describeRecord(record)
  return (
    <Link {...link(record.id)} className={resultRowClasses}>
      <ResultIcon name={icon} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="break-words font-bold text-lg leading-tight tracking-tight">
          {record.title}
        </span>
        {detail ? (
          <span className="break-words font-medium text-muted-foreground leading-snug">
            {detail}
          </span>
        ) : null}
      </span>
      {record.state === 'in_use' ? null : (
        <StatusBadge
          status={record.state === 'voided' ? 'voided' : 'draft'}
          label={stateLabels[record.state]}
        />
      )}
    </Link>
  )
}

export function RecordGroup({ group, search }: { group: Group; search: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const [isWhole, setIsWhole] = useState(false)
  const { kind, total } = group
  const whole = useQuery({
    queryKey: ['search', brand.id, search, kind],
    enabled: isWhole,
    queryFn: () => searchEverything(client, brand.id, search, kind),
  })
  const records = (isWhole && whole.data) || group.records
  const hasMore = total > group.records.length

  return (
    <ResultGroup title={texts.kinds[kind].title}>
      {records.map((record) => (
        <li key={record.id}>
          <RecordLink record={record} />
        </li>
      ))}
      {isWhole && whole.data && whole.data.length < total ? (
        <li className="px-3 py-2 text-muted-foreground">
          {texts.firstOnly
            .replace('{shown}', formatNumber(whole.data.length))
            .replace('{total}', formatNumber(total))}
        </li>
      ) : null}
      {hasMore ? (
        <li>
          <button
            type="button"
            aria-expanded={isWhole}
            aria-busy={whole.isLoading}
            onClick={() => setIsWhole(!isWhole)}
            className={`${resultRowClasses} w-full text-primary`}
          >
            {isWhole ? texts.fewer : texts.all.replace('{total}', formatNumber(total))}
          </button>
        </li>
      ) : null}
    </ResultGroup>
  )
}
