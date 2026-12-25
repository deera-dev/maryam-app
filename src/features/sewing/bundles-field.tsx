import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import { bundleRows, countBundles, readBundles } from './bundle-rules'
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
  const { oneColor, typed } = readBundles(value)
  const rows = bundleRows(model, oneColor).filter(({ remaining }) => remaining > 0)
  const hasColors = model.sizes.some(({ colors }) => colors.length > 1)

  return (
    <section aria-labelledby="bundles" className="flex min-w-0 flex-col gap-4">
      <h2 id="bundles" className="font-display text-2xl">
        {texts.bundles}
      </h2>
      <p>{texts.bundlesHint}</p>
      {hasColors ? (
        <SelectField
          label={texts.colors}
          choices={colorChoices}
          value={oneColor ? 'one' : 'mixed'}
          onChange={({ target }) =>
            onChange(JSON.stringify({ oneColor: target.value === 'one', typed: {} }))
          }
        />
      ) : null}
      {rows.map(({ key, label, remaining }) => {
        const quantities = countBundles(typed[key] ?? '')
        const over = sum(quantities) - remaining
        return (
          <FormField
            key={key}
            label={label}
            inputMode="text"
            autoComplete="off"
            maxLength={500}
            hint={describe(quantities, remaining)}
            error={
              over > 0 ? texts.over.replace('{amount}', formatNumber(over)) : undefined
            }
            value={typed[key] ?? ''}
            onChange={({ target }) =>
              onChange(
                JSON.stringify({ oneColor, typed: { ...typed, [key]: target.value } }),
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
