import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { splitTransfers } from './split-transfers'

export function BroughtNote({ lines }: { lines: { transfer_amount: number }[] }) {
  const { brought, bringers } = splitTransfers(lines)
  if (bringers === 0) return null
  return (
    <p className="rounded-card bg-wash p-4">
      {messages.payroll.broughtToo
        .replace('{people}', formatNumber(bringers))
        .replace('{total}', formatRupiah(brought))}
    </p>
  )
}
