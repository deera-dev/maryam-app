import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { SelectField } from '@/shared/ui/select-field'
import { Sheet } from '@/shared/ui/sheet'
import { setPayDay } from './salary-requests'
import { useSalaryMonth } from './use-salary-month'

const texts = messages.salary
const lastDay = 31

const days = Array.from({ length: lastDay }, (_, place) => String(place + 1)).map(
  (value) => ({ value, label: nameDay(Number(value)) }),
)

function nameDay(day: number) {
  return day === lastDay ? texts.lastDay : texts.dayOf.replace('{day}', String(day))
}

export function PayDay() {
  const current = useSalaryMonth()
  if (!current.data) return null
  const { pay_day } = current.data
  return (
    <Sheet
      name="pay-day"
      title={texts.payDay}
      trigger={
        <Button variant="outline">
          {texts.payDayIs.replace('{day}', nameDay(pay_day).toLowerCase())}
        </Button>
      }
    >
      {(close) => <PayDayForm payDay={pay_day} onSaved={close} />}
    </Sheet>
  )
}

function PayDayForm({ payDay, onSaved }: { payDay: number; onSaved: () => void }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const [chosen, setChosen] = useState(String(payDay))
  const saving = useMutation({
    mutationFn: () => setPayDay(client, brand.id, Number(chosen)),
    onSuccess: () => {
      onSaved()
      toast(messages.form.saved)
    },
    onSettled: () => refreshRecords(queryClient),
  })

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        saving.mutate()
      }}
    >
      <p>{texts.payDayBody}</p>
      <SelectField
        label={texts.payDay}
        choices={days}
        value={chosen}
        onChange={({ target }) => setChosen(target.value)}
      />
      <FormError error={saving.error} />
      <Button type="submit" pending={saving.isPending}>
        {messages.form.save}
      </Button>
    </form>
  )
}
