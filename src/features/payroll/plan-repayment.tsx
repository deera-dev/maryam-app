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

const texts = messages.payroll

export function PlanRepayment({ line, payday }: { line: PayLine; payday: string }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const [typed, setTyped] = useState(line.repayment ? String(line.repayment) : '')
  const owed = line.balance_after + line.repayment
  const wage = line.sewing_wage + line.additions - line.deductions
  const most = Math.max(Math.min(owed, wage), 0)
  const amount = Number(typed)
  const saving = useMutation({
    mutationFn: () =>
      planRepayment(client, {
        brand_id: brand.id,
        worker_id: line.worker_id,
        pays_on: payday,
        amount,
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
        if (amount <= most) saving.mutate()
      }}
    >
      <MoneyField
        label={texts.repayment}
        hint={texts.repaymentHint.replace('{amount}', formatRupiah(owed))}
        error={
          amount > most
            ? texts.checkRepayment.replace('{amount}', formatRupiah(most))
            : undefined
        }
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
          {texts.saveRepayment}
        </Button>
      )}
    </form>
  )
}
