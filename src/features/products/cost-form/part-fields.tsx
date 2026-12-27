import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { eachPiece } from '../cost-lines'
import type { Source } from '../cost-parts'
import type { CostPart, ProductCosts } from '../cost-requests'
import { ClothRow } from './cloth-row'
import { type CostName, fillKnownPrice, namesFor } from './cost-names'
import { PartSection } from './part-section'
import { RecordedLines, recordedLines } from './recorded-lines'
import {
  blankRow,
  type CostRow,
  isCloth,
  nameKey,
  type readTypedCosts,
} from './typed-costs'
import { TypedRow } from './typed-row'

const texts = messages.costForm
const named: CostPart[] = ['fabric', 'lining', 'supply', 'other']

export type RowsValue = {
  rows: CostRow[]
  problems: ReturnType<typeof readTypedCosts>['problems']
  write: (rows: CostRow[]) => void
}

type PartFieldsProps = {
  part: CostPart
  cost: ProductCosts
  value: RowsValue
  source: Source | false | undefined
  names?: CostName[]
  isUnused?: boolean
  children?: ReactNode
}

export function PartFields(props: PartFieldsProps) {
  const { part, cost, value, source, names = [], isUnused = false, children } = props
  const { rows, problems, write } = value
  const { title, hint } = texts.parts[part]
  const hasRecords = recordedLines(cost, part).length > 0
  const known = namesFor(part, names).map(({ name }) => name)
  const isTaken = hasRecords && (part === 'fabric' || part === 'lining')
  const mine = rows.flatMap((row, place) => (row.part === part ? [{ row, place }] : []))
  const change = (place: number, changes: Partial<CostRow>) =>
    write(
      rows.map((row, at) => {
        if (at !== place) return row
        const changed = { ...row, ...changes } as CostRow
        return 'name' in changes ? fillKnownPrice(changed, names) : changed
      }),
    )

  return (
    <PartSection
      title={title}
      hint={hint}
      amount={eachPiece(cost[`${part}_cost`], cost.pieces || 1)}
      isMissing={cost.gaps.some((gap) => gap === part)}
    >
      <RecordedLines cost={cost} part={part} name={title} source={source || undefined} />
      {hasRecords ? null : children}
      {mine.length > 0 && !isUnused ? (
        <ul aria-label={title} className="flex flex-col gap-4">
          {mine.map(({ row, place }, index) => {
            const Row = isCloth(row) ? ClothRow : TypedRow
            return (
              <Row
                key={`${place}-${row.standard ? row.name : ''}`}
                row={row}
                title={row.name?.trim() || (index > 0 ? `${title} ${index + 1}` : title)}
                names={named.includes(part) ? known : undefined}
                problems={problems[place] ?? {}}
                counted={cost.items.find(
                  (item) => nameKey(item.part, item.name) === nameKey(part, row.name),
                )}
                pieces={cost.pieces}
                onChange={(changes) => change(place, changes)}
                onRemove={
                  part === 'fabric' && mine.length === 1
                    ? undefined
                    : () => write(rows.filter((_, at) => at !== place))
                }
              />
            )
          })}
        </ul>
      ) : null}
      {named.includes(part) && !isUnused && !isTaken ? (
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => write([...rows, blankRow(part)])}
        >
          <Plus aria-hidden className="size-5" />
          {texts.add[part as keyof typeof texts.add]}
        </Button>
      ) : null}
      {source && !hasRecords && !isUnused ? (
        <p className="text-muted-foreground">
          {texts.orRecord}{' '}
          <Link
            {...source}
            className="font-semibold text-primary underline underline-offset-4"
          >
            {texts.recordPlaces[part as keyof typeof texts.recordPlaces]}
          </Link>
          {texts.thenItReplaces}
        </p>
      ) : null}
    </PartSection>
  )
}
