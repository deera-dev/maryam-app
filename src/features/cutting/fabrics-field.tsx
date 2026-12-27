import { FabricPicker } from '@/shared/fabrics/fabric-picker'
import { messages } from '@/shared/messages'
import type { CuttingPreview } from './cutting-requests'
import { FabricFields } from './fabric-fields'
import type { CutPieces } from './fabric-share'
import { readUsedFabrics, startFabric, type UsedFabric } from './used-fabrics'

const texts = messages.cutting

type FabricsFieldProps = {
  value: string
  error: string | undefined
  preview: CuttingPreview
  cut: CutPieces
  onChange: (value: string) => void
}

export function FabricsField(props: FabricsFieldProps) {
  const { value, error, preview, cut, onChange } = props
  const fabrics = readUsedFabrics(value)
  const write = (next: UsedFabric[]) => onChange(JSON.stringify(next))

  function add(fabricId: string) {
    if (fabrics.some(({ fabric_id }) => fabric_id === fabricId)) return
    write([...fabrics, startFabric(fabricId)])
  }

  return (
    <>
      {fabrics.map((fabric) => (
        <FabricFields
          key={fabric.fabric_id}
          used={fabric}
          preview={preview}
          cut={cut}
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
