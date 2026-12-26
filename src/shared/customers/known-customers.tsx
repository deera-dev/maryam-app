import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { useSettled } from '@/shared/use-settled'
import { findCustomers, type KnownCustomer } from './customer-requests'

const texts = messages.customer
const fewestLetters = 2

function describe({ phone, phone_ending, address, regions }: KnownCustomer) {
  return joinFacts([
    phone ?? (phone_ending && texts.phoneEnding.replace('{digits}', phone_ending)),
    regions.length > 0 && texts.resellerIn.replace('{regions}', regions.join(', ')),
    address,
  ])
}

type KnownCustomersProps = {
  typed: string
  onPick: (customer: KnownCustomer) => void
  nobody?: ReactNode
}

export function KnownCustomers({ typed, onPick, nobody }: KnownCustomersProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const words = useSettled(typed.trim())
  const { data } = useQuery({
    queryKey: ['customers', 'known', brand.id, words],
    queryFn: () => findCustomers(client, brand.id, words),
    enabled: words.length >= fewestLetters,
  })
  if (!data || words !== typed.trim()) return null
  if (data.length === 0) return nobody

  return (
    <div className="panel overflow-hidden px-4 pt-3">
      <p className="text-muted-foreground">{texts.known}</p>
      <ul aria-label={texts.known}>
        {data.map((customer) => (
          <li key={customer.id} className="border-b last:border-b-0">
            <button
              type="button"
              className="-mx-4 flex min-h-16 w-[calc(100%+2rem)] flex-col justify-center gap-1 px-4 py-2 text-left outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50 focus-visible:ring-inset"
              onClick={() => onPick(customer)}
            >
              <span className="break-words font-bold text-lg leading-tight">
                {customer.name}
              </span>
              <span className="break-words text-muted-foreground">
                {describe(customer)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
