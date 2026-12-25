import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { PickerField } from '@/shared/list/picker-field'
import { messages } from '@/shared/messages'
import { formatSupply } from './supply-names'
import { listSupplies } from './supply-queries'

const noFilters = { levels: [], types: [], statuses: [] }

type SupplyPickerProps = {
  label: string
  chosen: string | null
  picked?: readonly string[]
  error?: string | undefined
  onPick: (supplyId: string) => void
}

export function SupplyPicker({ onPick, ...props }: SupplyPickerProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <PickerField
      {...props}
      name="pick-supply"
      title={messages.buySupply.pick}
      searchLabel={messages.supply.search}
      queryKey={['supplies', brand.id]}
      loadPage={(page) =>
        listSupplies(client, brand.id, { ...page, sort: 'name', chosen: noFilters })
      }
      onPick={({ id }) => onPick(id)}
    >
      {(row) => (
        <>
          <span className="break-words font-bold">{row.name}</span>
          <span className="text-muted-foreground">
            {messages.supply.left.replace(
              '{amount}',
              formatSupply(row.remaining, row.unit),
            )}
          </span>
        </>
      )}
    </PickerField>
  )
}
