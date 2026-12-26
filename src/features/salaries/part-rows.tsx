import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import { checkRow, type PartRow, readRows, writeRows } from './part-rules'

const texts = messages.salary

type PartRowsProps = {
  title: string
  add: string
  hint: string
  value: string
  error?: string | undefined
  onChange: (value: string) => void
}

export function PartRows(props: PartRowsProps) {
  const { title, add, hint, value, error, onChange } = props
  const rows = readRows(value)
  const [keys, setKeys] = useState<string[]>([])
  const keyOf = (place: number) => keys[place] ?? `row-${place}`

  function change(place: number, changes: Partial<PartRow>) {
    onChange(
      writeRows(rows.map((row, at) => (at === place ? { ...row, ...changes } : row))),
    )
  }

  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="float-left title mb-3 text-2xl">{title}</legend>
      {rows.map((row, place) => {
        const problems = error ? checkRow(row) : {}
        const name = row.label || `${title} ${place + 1}`
        return (
          <div key={keyOf(place)} className="panel flex flex-col gap-3 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                label={texts.partName}
                hint={place === 0 ? hint : undefined}
                autoComplete="off"
                maxLength={60}
                error={problems.label}
                value={row.label}
                onChange={({ target }) => change(place, { label: target.value })}
              />
              <MoneyField
                label={messages.payAdjustment.amount}
                error={problems.amount}
                value={row.amount}
                onChange={(amount) => change(place, { amount })}
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              aria-label={texts.removePart.replace('{name}', name)}
              onClick={() => {
                setKeys(rows.map((_, at) => keyOf(at)).filter((_, at) => at !== place))
                onChange(writeRows(rows.filter((_, at) => at !== place)))
              }}
            >
              <X aria-hidden className="size-5" />
              {texts.remove}
            </Button>
          </div>
        )
      })}
      <Button
        variant="outline"
        className="self-start"
        onClick={() => {
          setKeys([...rows.map((_, at) => keyOf(at)), crypto.randomUUID()])
          onChange(writeRows([...rows, { label: '', amount: '' }]))
        }}
      >
        <Plus aria-hidden className="size-5" />
        {add}
      </Button>
      {error ? (
        <p role="alert" className="font-semibold text-destructive">
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}
