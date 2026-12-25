import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { type Control, useWatch } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { findSimilarWorkers } from './worker-requests'
import type { WorkerInput, WorkerOutput } from './worker-rules'

const texts = messages.worker
const typingPause = 500

function useSettled(value: string) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), typingPause)
    return () => clearTimeout(timer)
  }, [value])
  return settled
}

type SimilarWorkersProps = {
  control: Control<WorkerInput, unknown, WorkerOutput>
  workerId: string | null
}

export function SimilarWorkers({ control, workerId }: SimilarWorkersProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const [name, kind, number] = useWatch({
    control,
    name: ['name', 'account_kind', 'account_number'],
  })
  const typedName = useSettled(name.trim())
  const typedNumber = useSettled(kind ? number.replace(/\D/g, '') : '')

  const similar = useQuery({
    queryKey: ['workers', 'similar', brand.id, workerId, typedName, typedNumber],
    queryFn: () =>
      findSimilarWorkers(client, {
        brand_id: brand.id,
        ...(workerId ? { worker_id: workerId } : {}),
        name: typedName,
        account_number: typedNumber,
      }),
    enabled: typedName.length > 1 || typedNumber.length > 4,
  })

  return (
    <div role="status" className="empty:hidden">
      {similar.data?.length ? (
        <ul className="flex flex-col gap-1 rounded-control bg-wash p-4">
          {similar.data.map(({ id, worker_code, worker_name, resemblance }) => (
            <li key={`${id}-${resemblance}`} className="break-words">
              {texts.similar[resemblance]
                .replace('{name}', worker_name)
                .replace('{code}', worker_code)}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
