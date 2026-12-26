import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { getCutter } from './cutter-requests'

export function CutterAccount({ cutterId }: { cutterId: string }) {
  const client = useClient()
  const cutter = useQuery({
    queryKey: ['cutters', 'account', cutterId],
    queryFn: () => getCutter(client, cutterId),
  })
  if (!cutter.data) return null
  return (
    <div className="flex flex-col items-start gap-1">
      <p>{messages.cutter.paidAs}</p>
      <Button asChild variant="link" size="inline">
        <Link to="/workers/$workerId" params={{ workerId: cutter.data.worker_id }}>
          {messages.cutter.openAccount}
        </Link>
      </Button>
    </div>
  )
}
