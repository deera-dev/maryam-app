import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { listMovedCards } from './move-requests'

const texts = messages.payroll

export function MovedCards({ payday }: { payday: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const moved = useQuery({
    queryKey: ['payroll', 'moved-cards', brand.id],
    queryFn: () => listMovedCards(client, brand.id),
  })
  const elsewhere = moved.data?.filter(({ pays_on }) => pays_on !== payday) ?? []

  return elsewhere.map(({ pays_on, cards }) => (
    <div
      key={pays_on}
      className="flex max-w-xl flex-col items-start gap-2 rounded-card bg-wash p-4"
    >
      <p>
        {texts.movedWaiting
          .replace('{amount}', formatNumber(cards))
          .replace('{date}', formatDay(pays_on))}
      </p>
      <Button asChild variant="link" size="inline">
        <Link to="/payroll/$payday" params={{ payday: pays_on }}>
          {texts.openMoved.replace('{date}', formatDay(pays_on))}
        </Link>
      </Button>
    </div>
  ))
}
