import { useQuery } from '@tanstack/react-query'
import type { ComponentProps } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { listPatternCodes } from './work-order-requests'

const listId = 'pattern-codes'

type PatternFieldProps = Omit<ComponentProps<typeof FormField>, 'label' | 'list'>

export function PatternField(props: PatternFieldProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const known = useQuery({
    queryKey: ['work_orders', 'patterns', brand.id],
    queryFn: () => listPatternCodes(client, brand.id),
  })
  return (
    <div>
      <FormField
        label={messages.workOrder.patternField}
        autoCapitalize="characters"
        autoComplete="off"
        maxLength={40}
        className="uppercase"
        list={listId}
        {...props}
      />
      <datalist id={listId}>
        {known.data?.map((code) => (
          <option key={code} value={code} />
        ))}
      </datalist>
    </div>
  )
}
