import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { listTasksInOrder } from './task-requests'
import { listWorkerChoices } from './worker-requests'

const texts = messages.finishingWork

export function useWorkerChoices() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery({
    queryKey: ['finishing', 'worker-choices', brand.id],
    queryFn: () => listWorkerChoices(client, brand.id),
  })
}

export function useWorkFilters() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const workers = useWorkerChoices()
  const tasks = useQuery({
    queryKey: ['finishing_tasks', brand.id, 'choices'],
    queryFn: () => listTasksInOrder(client, brand.id),
  })

  return [
    { id: 'dates' as const, label: texts.day, options: [], isDates: true },
    {
      id: 'tasks' as const,
      label: texts.task,
      options: (tasks.data ?? []).map(({ id, name }) => ({ value: id, label: name })),
    },
    {
      id: 'workers' as const,
      label: texts.worker,
      options: (workers.data ?? []).map(({ value, label }) => ({ value, label })),
    },
    {
      id: 'statuses' as const,
      label: messages.settings.statusLabel,
      options: toOptions(texts.statuses),
    },
  ]
}
