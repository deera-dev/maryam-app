import type { ReactNode } from 'react'
import { messages } from '@/shared/messages'
import { ProductPhoto } from '@/shared/product-models/product-photo'
import { formatPieces } from '@/shared/stock/stock-lines'
import { Button } from '@/shared/ui/button'
import { Sheet } from '@/shared/ui/sheet'
import { PickForm } from './pick-form'
import type { SellableModel, SellableSize } from './sellable-queries'
import { SizeChip } from './size-chip'
import type { SaleUnit, SoldLine } from './sold-lines'

const texts = messages.selling

type SellableItemProps = {
  model: SellableModel
  lines: SoldLine[]
  onPick: (line: SoldLine) => void
  onAddSet: (model: SellableModel, size: SellableSize) => void
}

export function codeOf({
  code,
  period_label,
}: Pick<SellableModel, 'code' | 'period_label'>) {
  return [code, period_label].filter(Boolean).join(' · ')
}

type PickSheetProps = Omit<SellableItemProps, 'onAddSet'> & {
  start?: { sizeId?: string; unit?: SaleUnit }
  trigger: ReactNode
}

function PickSheet({ model, lines, onPick, start = {}, trigger }: PickSheetProps) {
  return (
    <Sheet
      name={['pick', model.id, start.sizeId, start.unit].join(':')}
      title={codeOf(model)}
      trigger={trigger}
    >
      {(close) => (
        <PickForm
          model={model}
          start={start}
          lines={lines}
          onPick={(line) => {
            close()
            onPick(line)
          }}
        />
      )}
    </Sheet>
  )
}

function SoldToday({ model }: { model: SellableModel }) {
  if (model.sold_today === 0) return null
  return (
    <span className="text-muted-foreground">
      {texts.soldToday.replace('{pieces}', formatPieces(model.sold_today))}
    </span>
  )
}

function SizeChips({ onAddSet, ...props }: SellableItemProps) {
  const { model, lines } = props
  return model.sizes.map((size) => (
    <SizeChip key={size.id} model={model} size={size} lines={lines} onAddSet={onAddSet}>
      {(trigger) => (
        <PickSheet {...props} start={{ sizeId: size.id }} trigger={trigger} />
      )}
    </SizeChip>
  ))
}

export function SellableRow(props: SellableItemProps) {
  const { model, lines, onPick } = props
  const comesInSets = model.sizes.some(({ colors }) => colors.length > 1)
  return (
    <div className="flex flex-col gap-2.5 py-3.5">
      <div className="flex items-center justify-between gap-3">
        <p className="flex min-w-0 flex-col">
          <span className="break-words font-bold text-lg leading-tight tracking-tight">
            {codeOf(model)}
          </span>
          <SoldToday model={model} />
        </p>
        {comesInSets ? (
          <PickSheet
            {...{ model, lines, onPick }}
            start={{ unit: 'single_piece' }}
            trigger={
              <Button
                variant="outline"
                size="sm"
                aria-label={texts.piecesOf.replace('{code}', () => codeOf(model))}
              >
                {texts.pieces}
              </Button>
            }
          />
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <SizeChips {...props} />
      </div>
    </div>
  )
}

export function SellableTile(props: SellableItemProps) {
  const { model, lines, onPick } = props
  return (
    <div className="panel flex w-full min-w-0 flex-col overflow-hidden">
      <PickSheet
        {...{ model, lines, onPick }}
        trigger={
          <button
            type="button"
            className="press flex w-full min-w-0 flex-col text-left outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50 focus-visible:ring-inset"
          >
            <ProductPhoto
              code={codeOf(model)}
              path={model.photo_path}
              width="small"
              className="aspect-square w-full"
            />
            <span className="flex min-w-0 flex-col gap-0.5 px-3.5 pt-3.5">
              {model.photo_path ? (
                <span className="break-words font-bold text-lg leading-tight tracking-tight">
                  {codeOf(model)}
                </span>
              ) : null}
              <SoldToday model={model} />
            </span>
          </button>
        }
      />
      <div className="flex flex-col gap-2 p-2.5">
        <SizeChips {...props} />
      </div>
    </div>
  )
}
