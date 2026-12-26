import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { Sheet } from '@/shared/ui/sheet'
import { PayForm } from './pay-form'
import { formatMonth } from './salary-month'
import type { SalaryLine } from './salary-requests'

const texts = messages.salary

export function PaySalaries({ lines, month }: { lines: SalaryLine[]; month: string }) {
  const trigger =
    lines.length > 1
      ? texts.payAll.replace('{people}', formatNumber(lines.length))
      : texts.pay
  return (
    <Sheet
      name="pay-salaries"
      title={texts.payFor.replace('{month}', formatMonth(month))}
      trigger={<Button className="sm:self-start">{trigger}</Button>}
    >
      {(close) => <PayForm lines={lines} month={month} onPaid={close} />}
    </Sheet>
  )
}
