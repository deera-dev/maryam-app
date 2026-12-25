import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { getFabricStock } from '@/shared/fabrics/fabric-queries'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { listSizeChoices } from './cutting-requests'
import { filledPieces, readPieces } from './cutting-rules'
import { isUsed, readUsedFabrics } from './used-fabrics'

const texts = messages.cutting

type ResultsFieldProps = {
  fabrics: string
  mainFabricId: string
  value: string
  error: string | undefined
  onChange: (value: string) => void
}

export function ResultsField(props: ResultsFieldProps) {
  const { fabrics, mainFabricId, value, error, onChange } = props
  const client = useClient()
  const { brand } = useCurrentStaff()
  const sizes = useQuery({
    queryKey: ['sizes', 'choices', brand.id],
    queryFn: () => listSizeChoices(client, brand.id),
  })
  const stock = useQuery({
    queryKey: ['fabrics', 'stock', mainFabricId],
    queryFn: () => getFabricStock(client, mainFabricId),
  })
  const main = readUsedFabrics(fabrics).find(
    ({ fabric_id }) => fabric_id === mainFabricId,
  )
  const colors = (stock.data ?? []).filter(({ colorway_id }) => {
    const used = main?.colorways[colorway_id]
    return used && isUsed(used)
  })
  const typed = readPieces(value)
  const total = filledPieces(value)
    .filter((cut) => colors.some(({ colorway_id }) => colorway_id === cut.colorway_id))
    .reduce((sum, { quantity }) => sum + (quantity || 0), 0)

  return (
    <section
      aria-labelledby="cutting-results"
      className="flex min-w-0 flex-col gap-4 border-t pt-5"
    >
      <h2 id="cutting-results" className="font-extrabold text-xl">
        {texts.results}
      </h2>
      {sizes.data?.length === 0 ? <p>{texts.noSizes}</p> : null}
      {colors.map(({ colorway_id, code, color_name }) => (
        <fieldset key={colorway_id} className="min-w-0">
          <legend className="mb-2 font-bold">
            {[code, color_name].filter(Boolean).join(' · ')}
          </legend>
          <div className="grid grid-cols-2 items-end gap-3">
            {sizes.data?.map((size) => (
              <FormField
                key={size.id}
                label={size.name}
                inputMode="numeric"
                autoComplete="off"
                value={typed[colorway_id]?.[size.id] ?? ''}
                onChange={({ target }) =>
                  onChange(
                    JSON.stringify({
                      ...typed,
                      [colorway_id]: { ...typed[colorway_id], [size.id]: target.value },
                    }),
                  )
                }
              />
            ))}
          </div>
        </fieldset>
      ))}
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
      <p role="status" className="font-extrabold text-xl">
        {texts.pieces.replace('{amount}', formatNumber(total))}
      </p>
    </section>
  )
}
