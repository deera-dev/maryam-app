import { X } from 'lucide-react'
import { FabricPicker } from '@/shared/fabrics/fabric-picker'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { useFabricNames } from './use-fabric-name'
import { readIds } from './work-order-rules'

const texts = messages.workOrder

type CombinationsFieldProps = {
  value: string
  mainFabricId: string
  onChange: (value: string) => void
}

export function CombinationsField(props: CombinationsFieldProps) {
  const { value, mainFabricId, onChange } = props
  const ids = readIds(value).filter((id) => id !== mainFabricId)
  const names = useFabricNames(ids)
  const write = (next: string[]) => onChange(JSON.stringify(next))

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {ids.length > 0 ? (
        <ul aria-label={texts.combination} className="flex flex-col gap-2">
          {ids.map((id, index) => (
            <li
              key={id}
              className="flex min-h-13 items-center justify-between gap-3 rounded-control bg-wash py-1.5 pr-1.5 pl-5"
            >
              <span className="min-w-0 break-words font-bold">{names[index]}</span>
              <Button
                variant="outline"
                size="sm"
                aria-label={messages.cutting.removeFabric.replace(
                  '{name}',
                  names[index] ?? '',
                )}
                onClick={() => write(ids.filter((other) => other !== id))}
              >
                <X aria-hidden className="size-5" />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      <FabricPicker
        name="pick-combination"
        label={texts.addCombination}
        chosen={null}
        onPick={(id) => {
          if (id !== mainFabricId && !ids.includes(id)) write([...ids, id])
        }}
      />
    </div>
  )
}
