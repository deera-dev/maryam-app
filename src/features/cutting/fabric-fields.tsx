import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { fabricName } from '@/shared/fabrics/fabric-names'
import { getFabric, getFabricStock } from '@/shared/fabrics/fabric-queries'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { Button } from '@/shared/ui/button'
import { SelectField } from '@/shared/ui/select-field'
import { ColorwayField } from './colorway-field'
import type { CuttingPreview } from './cutting-requests'
import { isUsed, type LengthUnit, type UsedFabric } from './used-fabrics'

const texts = messages.cutting
const lengthUnits = (['yard', 'meter', 'centimeter'] as const).map((value) => ({
  value,
  label: messages.receiveFabric.units[value],
}))
const unused = { quantity: '', lots: null }

type FabricFieldsProps = {
  used: UsedFabric
  preview: CuttingPreview
  onChange: (used: UsedFabric) => void
  onRemove: () => void
}

export function FabricFields({ used, preview, onChange, onRemove }: FabricFieldsProps) {
  const client = useClient()
  const fabric = useQuery({
    queryKey: ['fabrics', 'chosen', used.fabric_id],
    queryFn: () => getFabric(client, used.fabric_id),
  })
  const stock = useQuery({
    queryKey: ['fabrics', 'stock', used.fabric_id],
    queryFn: () => getFabricStock(client, used.fabric_id),
  })
  const failed = [fabric, stock].find(({ isError, data }) => isError && !data)

  if (failed) {
    return <RetryMessage error={failed.error} onRetry={() => failed.refetch()} />
  }
  if (!fabric.data || !stock.data) return <Loading />

  const isPanel = fabric.data.unit === 'panel'
  const unit = isPanel ? 'panel' : used.unit
  const typed = (colorwayId: string) => used.colorways[colorwayId] ?? unused
  const shown = stock.data.filter(
    ({ colorway_id, remaining }) => remaining > 0 || isUsed(typed(colorway_id)),
  )

  return (
    <fieldset className="flex min-w-0 flex-col gap-4 border-t pt-5">
      <legend className="sr-only">{fabricName(fabric.data)}</legend>
      <div className="flex items-start justify-between gap-3">
        <p aria-hidden className="min-w-0 break-words font-extrabold text-xl">
          {fabricName(fabric.data)}
        </p>
        <Button
          variant="outline"
          size="sm"
          aria-label={texts.removeFabric.replace('{name}', fabricName(fabric.data))}
          onClick={onRemove}
        >
          <X aria-hidden className="size-5" />
        </Button>
      </div>
      {isPanel || shown.length === 0 ? null : (
        <SelectField
          label={messages.receiveFabric.unit}
          choices={lengthUnits}
          value={used.unit}
          onChange={({ target }) =>
            onChange({ ...used, unit: target.value as LengthUnit })
          }
        />
      )}
      {shown.length === 0 ? <p>{texts.usedUp}</p> : null}
      {shown.map(({ colorway_id, code, color_name, remaining }) => (
        <ColorwayField
          key={colorway_id}
          name={[code, color_name].filter(Boolean).join(' · ')}
          remaining={remaining}
          fabricUnit={isPanel ? 'panel' : 'yard'}
          canCopy={unit === (isPanel ? 'panel' : 'yard')}
          used={typed(colorway_id)}
          preview={preview.colorways.find((row) => row.colorway_id === colorway_id)}
          onChange={(changed) =>
            onChange({
              ...used,
              unit,
              colorways: { ...used.colorways, [colorway_id]: changed },
            })
          }
        />
      ))}
    </fieldset>
  )
}
