import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import type { Customer } from '@/shared/customers/customer-requests'
import { joinFacts } from '@/shared/list/list-table'
import { PickerRows } from '@/shared/list/picker-rows'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { Sheet } from '@/shared/ui/sheet'
import { type CustomerRow, listCustomers, mergeCustomers } from './customer-requests'
import { describeChannels } from './customer-table'

const texts = messages.customer

export function MergeCustomer({ customer }: { customer: Customer }) {
  return (
    <Sheet
      name="merge-customer"
      title={texts.merge}
      trigger={<Button variant="outline">{texts.merge}</Button>}
    >
      {(close) => <MergeChoice customer={customer} onMerged={close} />}
    </Sheet>
  )
}

type MergeChoiceProps = { customer: Customer; onMerged: () => void }

function MergeChoice({ customer, onMerged }: MergeChoiceProps) {
  const client = useClient()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const [other, setOther] = useState<CustomerRow | null>(null)
  const merge = useMutation({
    mutationFn: (otherId: string) => mergeCustomers(client, customer.id, otherId),
    onSuccess: async (keptId) => {
      toast(texts.merged)
      if (keptId === customer.id) return onMerged()
      await navigate({
        to: '/customers/$customerId',
        params: { customerId: keptId },
        replace: true,
      })
    },
    onSettled: () => refreshRecords(queryClient),
  })

  if (!other) {
    return (
      <PickerRows<CustomerRow>
        title={texts.mergeWith}
        searchLabel={texts.search}
        queryKey={['customers', brand.id]}
        leaveOut={customer.id}
        loadPage={(page) =>
          listCustomers(client, brand.id, {
            ...page,
            sort: 'name',
            chosen: { channels: [], regions: [], unpaid: [], statuses: [] },
          })
        }
        onPick={setOther}
      >
        {(row) => (
          <>
            <span className="break-words font-bold">{row.name}</span>
            <span className="break-words text-muted-foreground">
              {joinFacts([row.phone, row.address, describeChannels(row)])}
            </span>
          </>
        )}
      </PickerRows>
    )
  }
  return (
    <div className="flex flex-col gap-5">
      <p>
        {texts.mergeBody.replace('{other}', other.name).replace('{name}', customer.name)}
      </p>
      <FormError error={merge.error} />
      <Button pending={merge.isPending} onClick={() => merge.mutate(other.id)}>
        {texts.mergeNow}
      </Button>
      <Button variant="outline" onClick={() => setOther(null)}>
        {texts.pickOther}
      </Button>
    </div>
  )
}
