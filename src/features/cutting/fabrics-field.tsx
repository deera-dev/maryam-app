import { FabricPicker } from '@/shared/fabrics/fabric-picker'
import { messages } from '@/shared/messages'
import type { CuttingPreview } from './cutting-requests'
import { FabricFields } from './fabric-fields'
import { readUsedFabrics, type UsedFabric } from './used-fabrics'

const texts = messages.cutting

type FabricsFieldProps = {
  value: string
  error: string | undefined
  preview: CuttingPreview
  onChange: (value: string) => void
}

export function FabricsField({ value, error, preview, onChange }: FabricsFieldProps) {
  const fabrics = readUsedFabrics(value)
  const write = (next: UsedFabric[]) => onChange(JSON.stringify(next))

  function add(fabricId: string) {
    if (fabrics.some(({ fabric_id }) => fabric_id === fabricId)) return
    write([...fabrics, { fabric_id: fabricId, unit: 'yard', colorways: {} }])
  }

  return (
    <>
      {fabrics.map((fabric) => (
        <FabricFields
          key={fabric.fabric_id}
          used={fabric}
          preview={preview}
          onChange={(changed) =>
            write(fabrics.map((other) => (other === fabric ? changed : other)))
          }
          onRemove={() => write(fabrics.filter((other) => other !== fabric))}
        />
      ))}
      <FabricPicker
        label={fabrics.length === 0 ? texts.fabric : texts.addFabric}
        chosen={null}
        error={error}
        onPick={add}
      />
    </>
  )
}
