import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import { bundleRows, countBundles, readBundles, splitEvenly } from './bundle-rules'
import type { ModelToSew } from './model-requests'

const texts = messages.issueCards
const colorChoices = [
  { value: 'mixed', label: texts.mixedColors },
  { value: 'one', label: texts.oneColor },
]

type BundlesFieldProps = {
  model: ModelToSew
  value: string
  error: string | undefined
  onChange: (value: string) => void
}

const sum = (quantities: number[]) => quantities.reduce((total, one) => total + one, 0)

function describe(quantities: number[], remaining: number) {
  if (quantities.length === 0) {
    return texts.left.replace('{amount}', formatNumber(remaining))
  }
  return texts.counted
    .replace('{cards}', formatNumber(quantities.length))
    .replace('{pieces}', formatNumber(sum(quantities)))
    .replace('{left}', formatNumber(remaining - sum(quantities)))
}

export function BundlesField({ model, value, error, onChange }: BundlesFieldProps) {
  const { oneColor, perCard, typed } = readBundles(value)
  const rows = bundleRows(model, oneColor).filter(({ remaining }) => remaining > 0)
  const split = (choice: { oneColor: boolean; perCard: string }) =>
    onChange(JSON.stringify({ ...choice, typed: splitEvenly(model, choice) }))
  const hasColors = model.sizes.some(({ colors }) => colors.length > 1)

  return (
    <section aria-labelledby="bundles" className="flex min-w-0 flex-col gap-4">
      <h2 id="bundles" className="title text-2xl">
        {texts.bundles}
      </h2>
      {hasColors ? (
        <SelectField
          label={texts.colors}
          choices={colorChoices}
          value={oneColor ? 'one' : 'mixed'}
          onChange={({ target }) => split({ oneColor: target.value === 'one', perCard })}
        />
      ) : null}
      <FormField
        label={texts.perCard}
        hint={texts.perCardHint}
        inputMode="numeric"
        autoComplete="off"
        maxLength={4}
        value={perCard}
        onChange={({ target }) => split({ oneColor, perCard: target.value })}
      />
      <p>{texts.bundlesHint}</p>
      {rows.map(({ key, label, remaining }) => {
        const quantities = countBundles(typed[key] ?? '')
        const over = sum(quantities) - remaining
        return (
          <FormField
            key={key}
            label={label}
            inputMode="decimal"
            autoComplete="off"
            maxLength={500}
            hint={describe(quantities, remaining)}
            error={
              over > 0 ? texts.over.replace('{amount}', formatNumber(over)) : undefined
            }
            value={typed[key] ?? ''}
            onChange={({ target }) =>
              onChange(
                JSON.stringify({
                  oneColor,
                  perCard,
                  typed: { ...typed, [key]: target.value },
                }),
              )
            }
          />
        )
      })}
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  )
}
