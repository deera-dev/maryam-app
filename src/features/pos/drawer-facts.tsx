import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Facts } from '@/shared/records/facts'
import type { DrawerPreview } from './closing-requests'

const texts = messages.cashClosing

type DrawerFactsProps = {
  drawer: Pick<
    DrawerPreview,
    | 'opening_amount'
    | 'cash_sales'
    | 'refunds'
    | 'others'
    | 'recorded_amount'
    | 'transfers'
    | 'qris'
  >
  isFirst?: boolean
}

export function DrawerFacts({ drawer, isFirst = false }: DrawerFactsProps) {
  const unlessNone = (amount: number) => (amount === 0 ? null : formatRupiah(amount))
  return (
    <Facts
      facts={[
        {
          label: isFirst ? texts.firstOpening : texts.opening,
          value: formatRupiah(drawer.opening_amount),
        },
        { label: texts.cashSales, value: formatRupiah(drawer.cash_sales) },
        { label: texts.refunds, value: unlessNone(drawer.refunds) },
        { label: texts.others, value: unlessNone(drawer.others) },
        { label: texts.recorded, value: formatRupiah(drawer.recorded_amount) },
        { label: texts.transfers, value: unlessNone(drawer.transfers) },
        { label: texts.qris, value: unlessNone(drawer.qris) },
      ]}
    />
  )
}
