import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { handlesSalaryOf, useCurrentStaff } from '@/shared/current-staff'
import { PickerField } from '@/shared/list/picker-field'
import { messages } from '@/shared/messages'
import { thisMonth } from './salary-month'
import { getStaffSalary, listSalaries } from './salary-requests'

const texts = messages.salary

type StaffPickerProps = {
  staffId: string
  error?: string | undefined
  onPick: (staffId: string) => void
}

export function StaffPicker({ staffId, error, onPick }: StaffPickerProps) {
  const client = useClient()
  const current = useCurrentStaff()
  const { brand } = current
  const chosen = useQuery({
    queryKey: ['salaries', 'person', brand.id, staffId],
    queryFn: () => getStaffSalary(client, brand.id, staffId),
    enabled: staffId !== '',
  })

  return (
    <PickerField
      name="pick-staff"
      label={messages.staff.title}
      title={texts.pickStaff}
      searchLabel={messages.staff.search}
      chosen={staffId ? (chosen.data?.staff_name ?? '') : null}
      error={error}
      queryKey={['salaries', 'picker', brand.id]}
      loadPage={({ search, after_id }) =>
        after_id
          ? Promise.resolve([])
          : listSalaries(client, brand.id, thisMonth(), { search }).then((people) =>
              people.filter(({ id }) => handlesSalaryOf(current, id)),
            )
      }
      onPick={({ id }) => onPick(id)}
    >
      {({ staff_name }) => <span className="break-words font-bold">{staff_name}</span>}
    </PickerField>
  )
}
