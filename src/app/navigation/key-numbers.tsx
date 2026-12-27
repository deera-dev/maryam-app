import { useQuery } from '@tanstack/react-query'
import { Link, type LinkProps } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { cn } from '@/shared/cn'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'

const texts = messages.keyNumbers

const places = {
  sales_today: { to: '/reports/sales', search: { by: 'document', period: 'today' } },
  profit_this_month: { to: '/reports/profit', search: { by: 'day' } },
  cash: { to: '/reports/cash', search: { by: 'account' } },
  low_supplies: { to: '/supplies', search: { status: 'low,used_up' } },
  low_goods: { to: '/products', search: { status: 'low' } },
} satisfies Record<string, Pick<LinkProps, 'to' | 'search'>>

type KeyNumber = keyof typeof places

const counted = { low_supplies: texts.kinds, low_goods: texts.codes }

function describe(key: KeyNumber, amount: number) {
  if (key !== 'low_supplies' && key !== 'low_goods') return formatRupiah(amount)
  return amount > 0 ? counted[key].replace('{amount}', formatNumber(amount)) : texts.none
}

export function KeyNumbers() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const numbers = useQuery({
    queryKey: ['key-numbers', brand.id],
    enabled: brand.is_owner,
    queryFn: async () => {
      const { data, error } = await client.rpc('get_key_numbers', { brand_id: brand.id })
      if (error) throw error
      return data[0] ?? null
    },
  })
  if (!brand.is_owner || (numbers.isError && !numbers.data)) return null

  const { data } = numbers
  const shown = (Object.keys(places) as KeyNumber[]).filter(
    (key) => key !== 'low_goods' || (data && data.low_goods > 0),
  )

  return (
    <section aria-labelledby="key-numbers" className="flex flex-col gap-3 pt-4">
      <h2 id="key-numbers" className="title text-2xl">
        {texts.title}
      </h2>
      <ul
        className={cn(
          'grid grid-cols-2 gap-2.5 lg:grid-cols-4',
          shown.length > 4 && 'xl:grid-cols-5',
        )}
      >
        {shown.map((key) => (
          <li key={key} className="panel overflow-hidden">
            <Link
              {...places[key]}
              className="press flex h-full min-h-21 min-w-0 flex-col justify-center gap-0.5 px-4 py-3 outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50 focus-visible:ring-inset sm:px-5"
            >
              <span className="font-semibold text-muted-foreground">
                {texts.names[key]}
              </span>{' '}
              <span
                className={cn(
                  'title break-words font-bold text-xl sm:text-2xl',
                  !data && 'opacity-40',
                )}
              >
                {data ? describe(key, data[key]) : texts.counting}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
