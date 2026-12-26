import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { getFabricStock } from '@/shared/fabrics/fabric-queries'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { useSizes } from '@/shared/records/use-sizes'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import { filledPieces, readPieces } from './cutting-rules'
import { isUsed, readUsedFabrics } from './used-fabrics'

const texts = messages.cutting

type ResultsFieldProps = {
  fabrics: string
  mainFabricId: string
  sizeIds: string[] | undefined
  colorwayIds: string[] | undefined
  value: string
  error: string | undefined
  onChange: (value: string) => void
}

export function ResultsField(props: ResultsFieldProps) {
  const { fabrics, mainFabricId, sizeIds, colorwayIds, value, error, onChange } = props
  const client = useClient()
  const sizes = useSizes()
  const [showsAll, setShowsAll] = useState(sizeIds === undefined)
  const stock = useQuery({
    queryKey: ['fabrics', 'stock', mainFabricId],
    queryFn: () => getFabricStock(client, mainFabricId),
  })
  const main = readUsedFabrics(fabrics).find(
    ({ fabric_id }) => fabric_id === mainFabricId,
  )
  const colors = (stock.data ?? []).filter(({ colorway_id }) => {
    if (colorwayIds) return colorwayIds.includes(colorway_id)
    const used = main?.colorways[colorway_id]
    return used && isUsed(used)
  })
  const typed = readPieces(value)
  const typedSizes = Object.values(typed).flatMap(Object.keys)
  const shownSizes = (sizes.data ?? []).filter(
    ({ id }) => showsAll || sizeIds?.includes(id) || typedSizes.includes(id),
  )
  const total = filledPieces(value)
    .filter((cut) => colors.some(({ colorway_id }) => colorway_id === cut.colorway_id))
    .reduce((sum, { quantity }) => sum + (quantity || 0), 0)

  return (
    <section
      aria-labelledby="cutting-results"
      className="flex min-w-0 flex-col gap-4 border-t pt-5"
    >
      <h2 id="cutting-results" className="title text-2xl">
        {texts.results}
      </h2>
      {sizes.data?.length === 0 ? <p>{texts.noSizes}</p> : null}
      {colors.map(({ colorway_id, code, color_name }) => (
        <fieldset key={colorway_id} className="min-w-0">
          <legend className="mb-2 font-bold">
            {[code, color_name].filter(Boolean).join(' · ')}
          </legend>
          <div className="grid grid-cols-2 items-end gap-3">
            {shownSizes.map((size) => (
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
      {colors.length > 0 && shownSizes.length < (sizes.data?.length ?? 0) ? (
        <Button
          variant="outline"
          className="self-start"
          onClick={() => setShowsAll(true)}
        >
          {messages.workOrder.otherSizes}
        </Button>
      ) : null}
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
      <p role="status" className="font-bold text-2xl">
        {texts.pieces.replace('{amount}', formatNumber(total))}
      </p>
    </section>
  )
}
