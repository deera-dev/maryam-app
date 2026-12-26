import { useState } from 'react'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import { Button } from '@/shared/ui/button'
import { MoneyField } from '@/shared/ui/money-field'
import { Stepper } from '@/shared/ui/stepper'
import { buildLine, describeLacking, offeredColors, splitSet } from './pick-rules'
import type { SellableModel, SellableSize } from './sellable-queries'
import { lineId, lineWorth, type SaleUnit, type SoldLine } from './sold-lines'

const texts = messages.selling

type PickAmountsProps = {
  model: SellableModel
  size: SellableSize
  unit: SaleUnit
  lines: SoldLine[]
  replaces?: string | undefined
  onPick: (line: SoldLine) => void
}

export function PickAmounts(props: PickAmountsProps) {
  const { model, size, unit, lines, replaces, onPick } = props
  const id = lineId(model.id, size.id, unit)
  const known = lines.find((line) => line.id === id)
  const colors = offeredColors(
    size,
    lines.filter((line) => line.id !== replaces),
    id,
  )
  const [sets, setSets] = useState(known?.items[0]?.quantity ?? 1)
  const [pieces, setPieces] = useState<Record<string, number>>(() =>
    Object.fromEntries(known?.items.map((item) => [item.id, item.quantity]) ?? []),
  )
  const [price, setPrice] = useState(known?.price ?? (size.price ?? '').toString())
  const [isChecked, setChecked] = useState(false)

  const { full, lacking } = splitSet(colors, Math.max(sets, 1))
  const amounts =
    unit === 'color_set'
      ? full.map((color) => ({ ...color, quantity: sets }))
      : colors.map((color) => ({ ...color, quantity: pieces[color.id] ?? 0 }))
  const items = amounts
    .filter(({ quantity }) => quantity > 0)
    .map(({ id: itemId, name, quantity }) => ({ id: itemId, name, quantity }))
  const line = buildLine({ model, size, unit, price, items })
  const isShort = unit === 'color_set' && lacking.length > 0

  function pick() {
    setChecked(true)
    if (items.length > 0 && Number(price) > 0) onPick(line)
  }

  return (
    <fieldset
      className="flex min-w-0 flex-col gap-5"
      onKeyDown={(event) => {
        if (event.key !== 'Enter' || !(event.target instanceof HTMLInputElement)) return
        event.preventDefault()
        pick()
      }}
    >
      {unit === 'color_set' ? (
        <Stepper
          label={texts.setCount}
          hint={texts.setHint
            .replace('{sets}', formatNumber(Math.min(...colors.map(({ left }) => left))))
            .replace('{pieces}', formatNumber(colors.length))}
          value={sets}
          max={Math.max(...colors.map(({ left }) => left))}
          onChange={setSets}
        />
      ) : (
        colors.map(({ id: itemId, name, left }) => (
          <Stepper
            key={itemId}
            label={name}
            hint={texts.left.replace('{amount}', formatNumber(left))}
            value={pieces[itemId] ?? 0}
            max={left}
            onChange={(quantity) => setPieces({ ...pieces, [itemId]: quantity })}
          />
        ))
      )}
      {isShort ? (
        <p role="alert" className="rounded-card bg-wash px-5 py-3 font-semibold">
          {describeLacking(lacking)}
        </p>
      ) : null}
      <MoneyField
        label={texts.price}
        hint={size.price === null ? texts.noPrice : describeUsualPrice(size.price, price)}
        error={isChecked && !Number(price) ? texts.checkPrice : undefined}
        value={price}
        onChange={setPrice}
      />
      {isChecked && items.length === 0 ? (
        <p role="alert" className="px-5 text-destructive">
          {texts.checkPieces}
        </p>
      ) : null}
      <p role="status" className="flex flex-wrap justify-between gap-x-4 px-1 font-bold">
        <span>
          {formatPieces(items.reduce((sum, { quantity }) => sum + quantity, 0))}
        </span>
        <span className="title text-2xl">{formatRupiah(lineWorth(line))}</span>
      </p>
      <Button onClick={pick}>
        {known
          ? texts.change
          : isShort && items.length > 0
            ? texts.addWithout.replace('{colors}', () =>
                lacking.map(({ name }) => name).join(', '),
              )
            : texts.add}
      </Button>
    </fieldset>
  )
}

function describeUsualPrice(usual: number, typed: string) {
  return Number(typed) === usual
    ? undefined
    : texts.usualPrice.replace('{price}', formatRupiah(usual))
}
