import type { ReactNode } from 'react'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { ProductPhoto } from '@/shared/product-models/product-photo'
import { formatPieces, formatSets } from '@/shared/stock/stock-lines'
import { Sheet } from '@/shared/ui/sheet'
import { PickForm } from './pick-form'
import type { SellableModel, SellableSize } from './sellable-queries'
import type { SoldLine } from './sold-lines'

const texts = messages.selling
const focusClasses =
  'press outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50'

type SellableItemProps = {
  model: SellableModel
  lines: SoldLine[]
  onPick: (line: SoldLine) => void
}

export function codeOf({
  code,
  period_label,
}: Pick<SellableModel, 'code' | 'period_label'>) {
  return [code, period_label].filter(Boolean).join(' · ')
}

type PickSheetProps = SellableItemProps & { size?: SellableSize; trigger: ReactNode }

function PickSheet({ model, lines, onPick, size, trigger }: PickSheetProps) {
  return (
    <Sheet
      name={`pick:${model.id}:${size?.id ?? ''}`}
      title={codeOf(model)}
      trigger={trigger}
    >
      {(close) => (
        <PickForm
          model={model}
          {...(size ? { start: { sizeId: size.id } } : {})}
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

export function SellableRow(props: SellableItemProps) {
  const { model } = props
  return (
    <div className="flex flex-col gap-2.5 py-3.5">
      <p className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="break-words font-bold text-lg leading-tight tracking-tight">
          {codeOf(model)}
        </span>
        <SoldToday model={model} />
      </p>
      <div className="flex flex-wrap gap-2">
        {model.sizes.map((size) => (
          <PickSheet
            key={size.id}
            {...props}
            size={size}
            trigger={
              <button
                type="button"
                className={`${focusClasses} flex min-h-13 flex-col items-start justify-center rounded-3xl bg-wash px-4 py-2 text-left leading-tight`}
              >
                <span className="font-bold">
                  {size.name}{' '}
                  <span className="text-primary">
                    {size.price === null ? texts.priceless : formatRupiah(size.price)}
                  </span>
                </span>{' '}
                <span className="text-muted-foreground">{describeStock(size)}</span>
              </button>
            }
          />
        ))}
      </div>
    </div>
  )
}

export function SellableTile(props: SellableItemProps) {
  const { model } = props
  return (
    <PickSheet
      {...props}
      trigger={
        <button
          type="button"
          className={`${focusClasses} panel flex w-full min-w-0 flex-col overflow-hidden text-left`}
        >
          <ProductPhoto
            code={codeOf(model)}
            path={model.photo_path}
            width="small"
            className="aspect-square w-full"
          />
          <span className="flex min-w-0 flex-col gap-0.5 p-3.5">
            {model.photo_path ? (
              <span className="break-words font-bold text-lg leading-tight tracking-tight">
                {codeOf(model)}
              </span>
            ) : null}
            {model.sizes.map((size) => (
              <span key={size.id} className="break-words text-muted-foreground">
                {`${size.name}: ${describeStock(size)}`}
              </span>
            ))}
            <SoldToday model={model} />
          </span>
        </button>
      }
    />
  )
}

function describeStock({ colors, quantity, set_count }: SellableSize) {
  return colors.length > 1 && set_count > 0
    ? formatSets(set_count)
    : formatPieces(quantity)
}
