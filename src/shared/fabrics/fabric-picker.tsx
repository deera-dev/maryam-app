import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { PickerField } from '@/shared/list/picker-field'
import { messages } from '@/shared/messages'
import { fabricName, formatQuantity } from './fabric-names'
import { listFabrics } from './fabric-queries'

const noFilters = {
  types: [],
  suppliers: [],
  colors: [],
  units: [],
  stock: [],
  statuses: [],
}

type FabricPickerProps = {
  name?: string
  label: string
  chosen: string | null
  error?: string | undefined
  onPick: (fabricId: string) => void
}

export function FabricPicker({ onPick, ...props }: FabricPickerProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <PickerField
      name="pick-fabric"
      {...props}
      title={messages.receiveFabric.pick}
      searchLabel={messages.fabric.search}
      queryKey={['fabrics', brand.id]}
      loadPage={(page) =>
        listFabrics(client, brand.id, { ...page, sort: 'stock', chosen: noFilters })
      }
      onPick={({ id }) => onPick(id)}
    >
      {(row) => (
        <>
          <span className="break-words font-bold">{fabricName(row)}</span>
          <span className="text-muted-foreground">
            {messages.fabric.left.replace(
              '{amount}',
              formatQuantity(row.remaining, row.unit),
            )}
          </span>
        </>
      )}
    </PickerField>
  )
}
