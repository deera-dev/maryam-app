import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { getWorker } from './worker-requests'

const texts = messages.worker

export function WorkerAccount({ workerId }: { workerId: string }) {
  const client = useClient()
  const worker = useQuery({
    queryKey: ['workers', 'detail', workerId],
    queryFn: () => getWorker(client, workerId),
  })
  const [account] = worker.data?.worker_payment_accounts ?? []

  if (!account) return <p className="py-4">{texts.noAccount}</p>
  return (
    <div className="panel flex max-w-md flex-col gap-1 p-4">
      <p>{account.provider}</p>
      <p className="break-all font-bold text-2xl">{account.account_number}</p>
      <p className="text-muted-foreground">
        {texts.holder.replace('{name}', account.account_holder)}
      </p>
    </div>
  )
}
