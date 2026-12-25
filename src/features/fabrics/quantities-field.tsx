import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { getFabricStock } from '@/shared/fabrics/fabric-queries'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { FormField } from '@/shared/ui/form-field'
import { readQuantities } from './receive-rules'

const texts = messages.receiveFabric

type QuantitiesFieldProps = {
  fabricId: string
  value: string
  error: string | undefined
  onChange: (value: string) => void
}

export function QuantitiesField({
  fabricId,
  value,
  error,
  onChange,
}: QuantitiesFieldProps) {
  const client = useClient()
  const colorways = useQuery({
    queryKey: ['fabrics', 'stock', fabricId],
    queryFn: () => getFabricStock(client, fabricId),
  })
  const typed = readQuantities(value)

  if (colorways.data === undefined) {
    return colorways.isError ? (
      <RetryMessage error={colorways.error} onRetry={() => colorways.refetch()} />
    ) : (
      <Loading />
    )
  }
  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-2 font-semibold">{texts.quantities}</legend>
      <p className="text-muted-foreground">{texts.quantitiesHint}</p>
      {colorways.data
        .filter(({ archived_at }) => archived_at === null)
        .map(({ colorway_id, code, color_name }) => (
          <FormField
            key={colorway_id}
            label={[code, color_name].filter(Boolean).join(' · ')}
            inputMode="decimal"
            autoComplete="off"
            value={typed[colorway_id] ?? ''}
            onChange={({ target }) =>
              onChange(JSON.stringify({ ...typed, [colorway_id]: target.value }))
            }
          />
        ))}
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}
