import type { UseFormReturn } from 'react-hook-form'
import { cn } from '@/shared/cn'
import { barClasses, SaveBar, stickyClasses } from '@/shared/drafts/save-bar'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { countPieces, readSoldLines } from '@/shared/selling/sold-lines'
import { formatPieces } from '@/shared/stock/stock-lines'
import { Button } from '@/shared/ui/button'
import { addUpSale, type SaleInput, type SaleOutput } from './sale-rules'
import { useCart } from './use-cart'

const texts = messages.sale

type SellingBarProps = {
  form: UseFormReturn<SaleInput, unknown, SaleOutput>
  pending: boolean
}

export function SellingBar({ form, pending }: SellingBarProps) {
  const cart = useCart()
  const pieces = countPieces(readSoldLines(form.watch('lines')))
  const total = (
    <>
      <span className="font-semibold">{formatPieces(pieces)}</span>
      <span className="title text-2xl">
        {formatRupiah(addUpSale(form.watch()).total)}
      </span>
    </>
  )
  return (
    <>
      <div className={cn('contents', !cart.isOpen && 'max-lg:hidden')}>
        <SaveBar total={total} pending={pending} label={texts.pay} />
      </div>
      {cart.isOpen || pieces === 0 ? null : (
        <div className={cn(stickyClasses, barClasses, 'lg:hidden')}>
          <div className="flex min-w-0 flex-1 flex-col">{total}</div>
          <Button variant="onSatin" onClick={cart.open}>
            {texts.cart}
          </Button>
        </div>
      )}
    </>
  )
}
