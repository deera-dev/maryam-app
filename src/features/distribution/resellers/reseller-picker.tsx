import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { joinFacts } from '@/shared/list/list-table'
import { PickerField } from '@/shared/list/picker-field'
import { messages } from '@/shared/messages'
import { useAddedRecord } from '@/shared/records/added-record'
import { Button } from '@/shared/ui/button'
import { getReseller, listResellers } from './reseller-requests'

const texts = messages.reseller

type ResellerPickerProps = {
  resellerId: string
  error?: string | undefined
  onPick: (resellerId: string) => void
}

export function ResellerPicker({ resellerId, error, onPick }: ResellerPickerProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  useAddedRecord('reseller', onPick)
  const chosen = useQuery({
    queryKey: ['resellers', 'chosen', resellerId],
    queryFn: () => getReseller(client, resellerId),
    enabled: resellerId !== '',
  })

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <PickerField
        name="pick-reseller"
        label={texts.one}
        title={texts.pick}
        searchLabel={texts.search}
        chosen={
          resellerId && chosen.data
            ? joinFacts([chosen.data.name, chosen.data.region])
            : null
        }
        error={error}
        queryKey={['resellers', brand.id, 'in-use']}
        loadPage={(page) =>
          listResellers(client, brand.id, {
            ...page,
            sort: 'name',
            chosen: { regions: [], unpaid: [], statuses: [] },
          })
        }
        onPick={({ id }) => onPick(id)}
      >
        {({ name, region }) => (
          <>
            <span className="break-words font-bold">{name}</span>
            <span className="break-words text-muted-foreground">{region}</span>
          </>
        )}
      </PickerField>
      <Button asChild variant="outline" size="sm" className="self-start">
        <Link to="/resellers/new" state={{ comesBack: true }}>
          <Plus aria-hidden className="size-5" />
          {texts.add}
        </Link>
      </Button>
    </div>
  )
}
