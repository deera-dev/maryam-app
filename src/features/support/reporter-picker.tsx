import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { PickerField } from '@/shared/list/picker-field'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { getReporterName, listReporters } from './report-requests'

const texts = messages.problemReport

type ReporterPickerProps = { staffId: string; onPick: (staffId: string) => void }

export function ReporterPicker({ staffId, onPick }: ReporterPickerProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const chosen = useQuery({
    queryKey: ['staff', 'name', brand.id, staffId],
    queryFn: () => getReporterName(client, brand.id, staffId),
    enabled: staffId !== '',
  })

  return (
    <div className="flex flex-col items-start gap-1 *:first:w-full">
      <PickerField
        name="pick-reporter"
        label={texts.reporter}
        title={texts.pickReporter}
        searchLabel={messages.staff.search}
        chosen={staffId ? (chosen.data ?? '') : null}
        hint={texts.reporterHint}
        queryKey={['staff', 'reporters', brand.id]}
        loadPage={(page) => listReporters(client, brand.id, page)}
        onPick={({ id }) => onPick(id)}
      >
        {({ name }) => <span className="break-words font-bold">{name}</span>}
      </PickerField>
      {staffId ? (
        <Button variant="link" size="inline" onClick={() => onPick('')}>
          {texts.clearReporter}
        </Button>
      ) : null}
    </div>
  )
}
