import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { PickerField } from '@/shared/list/picker-field'
import { messages } from '@/shared/messages'
import { getWorkerName, searchWorkers } from './worker-queries'

const texts = messages.workerPicker

type WorkerPickerProps = {
  workerId: string
  error?: string | undefined
  onPick: (workerId: string) => void
}

export function WorkerPicker({ workerId, error, onPick }: WorkerPickerProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const chosen = useQuery({
    queryKey: ['workers', 'name', workerId],
    queryFn: () => getWorkerName(client, workerId),
    enabled: workerId !== '',
  })

  return (
    <PickerField
      name="pick-worker"
      label={texts.label}
      title={texts.title}
      searchLabel={messages.worker.search}
      chosen={workerId ? (chosen.data ?? '') : null}
      error={error}
      queryKey={['workers', brand.id, 'picker']}
      loadPage={(page) => searchWorkers(client, brand.id, page)}
      onPick={({ id }) => onPick(id)}
    >
      {({ code, name }) => (
        <span className="break-words font-bold">
          {code} · {name}
        </span>
      )}
    </PickerField>
  )
}
