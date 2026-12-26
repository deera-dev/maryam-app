import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { moveToNextField } from '@/shared/drafts/next-field'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { MoneyField } from '@/shared/ui/money-field'
import { Sheet } from '@/shared/ui/sheet'
import { type PayLine, planRepayment } from './payroll-requests'
import { checkRepayment, repaymentLimits } from './repayment-limits'

const texts = messages.payroll

type PlanRepaymentsProps = { payday: string; lines: PayLine[] }

export function PlanRepayments({ payday, lines }: PlanRepaymentsProps) {
  const owing = lines.filter((line) => repaymentLimits(line).owed > 0)
  if (owing.length === 0) return null
  return (
    <Sheet
      name="plan-repayments"
      title={texts.repayment}
      trigger={
        <Button variant="outline" className="sm:self-start">
          {texts.repaymentsOf.replace('{people}', formatNumber(owing.length))}
        </Button>
      }
    >
      {(close) => <RepaymentsForm payday={payday} lines={owing} onSaved={close} />}
    </Sheet>
  )
}

function RepaymentsForm(props: PlanRepaymentsProps & { onSaved: () => void }) {
  const { payday, lines, onSaved } = props
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const [typed, setTyped] = useState<Record<string, string>>({})
  const [isAsked, setAsked] = useState(false)
  const planned = lines.map((line) => {
    const text = typed[line.worker_id] ?? (line.repayment ? String(line.repayment) : '')
    const amount = Number(text)
    return {
      line,
      text,
      amount,
      isChanged: amount !== line.repayment,
      ...repaymentLimits(line),
      ...checkRepayment(line, amount),
    }
  })
  const isValid = planned.every(({ error }) => !error)
  const hasAbove = planned.some(({ isAbove, isChanged }) => isAbove && isChanged)
  const saving = useMutation({
    mutationFn: async () => {
      for (const { line, amount, isAbove, isChanged } of planned) {
        if (!isChanged) continue
        await planRepayment(client, {
          brand_id: brand.id,
          worker_id: line.worker_id,
          pays_on: payday,
          amount,
          ...(isAbove ? { is_confirmed: true } : {}),
        })
      }
    },
    onSuccess: () => {
      onSaved()
      toast(texts.repaymentSaved)
    },
    onSettled: () => refreshRecords(queryClient),
  })

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onKeyDown={moveToNextField}
      onSubmit={(event) => {
        event.preventDefault()
        if (!isValid) return
        if (hasAbove && !isAsked) setAsked(true)
        else saving.mutate()
      }}
    >
      {planned.map(({ line, text, owed, wage, error, warning }) => (
        <MoneyField
          key={line.worker_id}
          label={`${line.worker_code} · ${line.worker_name}`}
          hint={
            warning ??
            texts.owedAndWage
              .replace('{owed}', formatRupiah(owed))
              .replace('{wage}', formatRupiah(wage))
          }
          error={error}
          value={text}
          onChange={(next) => {
            setAsked(false)
            setTyped({ ...typed, [line.worker_id]: next })
          }}
        />
      ))}
      <FormError error={saving.error} />
      <p role="status" className="title text-2xl">
        {texts.repaymentTotal.replace(
          '{amount}',
          formatRupiah(planned.reduce((sum, { amount }) => sum + amount, 0)),
        )}
      </p>
      <Button type="submit" pending={saving.isPending}>
        {hasAbove && isAsked ? texts.confirmRepayment : messages.form.save}
      </Button>
    </form>
  )
}
