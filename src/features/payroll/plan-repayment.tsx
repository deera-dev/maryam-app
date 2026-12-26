import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { MoneyField } from '@/shared/ui/money-field'
import { type PayLine, planRepayment } from './payroll-requests'
import { checkRepayment, repaymentLimits } from './repayment-limits'

const texts = messages.payroll

export function PlanRepayment({ line, payday }: { line: PayLine; payday: string }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const [typed, setTyped] = useState(line.repayment ? String(line.repayment) : '')
  const [asked, setAsked] = useState<number | null>(null)
  const { owed } = repaymentLimits(line)
  const amount = Number(typed)
  const { error, warning, isAbove } = checkRepayment(line, amount)
  const isAsking = isAbove && asked !== amount
  const saving = useMutation({
    mutationFn: () =>
      planRepayment(client, {
        brand_id: brand.id,
        worker_id: line.worker_id,
        pays_on: payday,
        amount,
        ...(isAbove ? { is_confirmed: true } : {}),
      }),
    onSuccess: () => toast(texts.repaymentSaved),
    onSettled: () => refreshRecords(queryClient),
  })

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (error) return
        if (isAsking) setAsked(amount)
        else saving.mutate()
      }}
    >
      <MoneyField
        label={texts.repayment}
        hint={warning ?? texts.repaymentHint.replace('{amount}', formatRupiah(owed))}
        error={error}
        value={typed}
        onChange={setTyped}
      />
      <FormError error={saving.error} />
      {amount === line.repayment ? null : (
        <Button
          type="submit"
          variant="outline"
          className="self-start"
          pending={saving.isPending}
        >
          {isAbove && !isAsking ? texts.confirmRepayment : texts.saveRepayment}
        </Button>
      )}
    </form>
  )
}
