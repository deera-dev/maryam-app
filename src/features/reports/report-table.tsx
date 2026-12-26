import { Link } from '@tanstack/react-router'
import { cn } from '@/shared/cn'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { rowClasses } from '@/shared/records/record-row'
import { StatusBadge } from '@/shared/ui/status-badge'
import { detailOfRow, formatAmount, labelInTable, nameOfRow } from './format-amount'
import type { ReportRow } from './report-requests'
import type { ReportSearch } from './report-search'
import type { ReportView } from './report-types'

const { tags } = messages.report
const tagStatuses = {
  provisional: 'pending',
  missing: 'voided',
  unpaid: 'pending',
  expense: 'draft',
  sewing_fault: 'draft',
} as const
const unbreakable = '\u00a0'

function TagBadge({ tag }: { tag: string | null }) {
  if (tag === null || !(tag in tags)) return null
  const label = tags[tag as keyof typeof tags]
  return (
    <span className="self-start">
      <StatusBadge status={tagStatuses[tag as keyof typeof tags]} label={label} />
    </span>
  )
}

export function tableOf(
  view: ReportView,
  search: ReportSearch,
): ListTable<ReportRow, string> {
  return {
    label: view.nameLabel,
    sort: view.isDated ? 'newest' : 'name',
    name: (row) =>
      view.isDated
        ? nameOfRow(view, row).replaceAll(' ', unbreakable)
        : nameOfRow(view, row),
    detail: (row) => detailOfRow(view, row),
    badge: ({ tag }) => <TagBadge tag={tag} />,
    page: (row) => view.open(row, search),
    columns: view.columns.map((column) => ({
      id: column.key,
      label: labelInTable(column),
      sort: column.key,
      amount: ({ amounts }) => amounts[column.key] ?? null,
    })),
  }
}

type ReportCardProps = { view: ReportView; row: ReportRow; search: ReportSearch }

export function ReportCard({ view, row, search }: ReportCardProps) {
  const link = view.open(row, search)
  const classes = cn(rowClasses, 'flex-col items-stretch justify-center gap-1')
  const content = <CardContent view={view} row={row} />
  return link ? (
    <Link {...link} className={classes}>
      {content}
    </Link>
  ) : (
    <div className={classes}>{content}</div>
  )
}

function CardContent({ view, row }: Omit<ReportCardProps, 'search'>) {
  const main = view.columns.find(({ key }) => key === view.main)
  const amount = row.amounts[view.main]
  const detail = detailOfRow(view, row)
  const facts = view.columns.filter(({ key }) => key !== view.main && row.amounts[key])

  return (
    <>
      <span className="flex flex-wrap items-baseline justify-between gap-x-4">
        <span className="min-w-0 break-words font-bold text-lg leading-tight tracking-tight">
          {nameOfRow(view, row)}
        </span>
        <span className="title ml-auto text-xl">
          {main && typeof amount === 'number' ? formatAmount(main.kind, amount) : '-'}
        </span>
      </span>
      {detail ? <span className="break-words">{detail}</span> : null}
      <TagBadge tag={row.tag} />
      {facts.length > 0 ? (
        <span className="flex flex-wrap gap-x-4 gap-y-0.5 text-muted-foreground">
          {facts.map(({ key, label, kind, isPlain }) => (
            <span key={key}>
              {isPlain ? null : `${label} `}
              <span className="font-semibold">
                {formatAmount(kind, row.amounts[key] ?? 0)}
              </span>
            </span>
          ))}
        </span>
      ) : null}
    </>
  )
}
