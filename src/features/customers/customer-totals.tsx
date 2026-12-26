import type { Customer } from '@/shared/customers/customer-requests'
import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Facts } from '@/shared/records/facts'
import { TotalPanel } from '@/shared/ui/total-panel'

const texts = messages.customer

export function CustomerTotals({ customer }: { customer: Customer }) {
  const { unpaid, returned, last_bought_on, merged_entries } = customer
  const otherPhones = merged_entries
    .map(({ phone }) => phone)
    .filter((phone) => phone && phone !== customer.phone)
  return (
    <>
      <TotalPanel label={texts.total} total={formatRupiah(customer.total)} />
      <Facts
        facts={[
          {
            label: messages.order.payments.unpaid,
            value: unpaid > 0 ? formatRupiah(unpaid) : null,
          },
          { label: texts.purchases, value: formatNumber(customer.purchases) },
          {
            label: texts.returned,
            value: returned > 0 ? formatRupiah(returned) : null,
          },
          {
            label: texts.lastBought,
            value: last_bought_on && formatDay(last_bought_on),
          },
          { label: texts.phone, value: customer.phone },
          { label: texts.otherPhones, value: otherPhones.join(', ') },
          { label: texts.address, value: customer.address },
          {
            label: messages.reseller.region,
            value: customer.resellers.map(({ region }) => region).join(', '),
          },
        ]}
      />
      <p className="text-muted-foreground">{texts.totalHint}</p>
    </>
  )
}
