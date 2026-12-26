import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Controller } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { MoneyField } from '@/shared/ui/money-field'
import { SelectField } from '@/shared/ui/select-field'
import { saveParts } from './part-requests'
import { PartRows } from './part-rows'
import {
  describeRows,
  fromItems,
  type PartInput,
  type PartOutput,
  partRules,
  sumParts,
} from './part-rules'
import { formatMonth, moveMonth, thisMonth } from './salary-month'
import { listSalaryItems } from './salary-requests'

const texts = messages.salary
const earliest = -2
const latest = 3

const labels = {
  starts_month: texts.startsMonth,
  base: texts.base,
  allowances: texts.allowances,
  fixed_deductions: texts.fixedDeductions,
}

function monthChoices() {
  return Array.from({ length: latest - earliest + 1 }, (_, place) => {
    const month = moveMonth(thisMonth(), earliest + place)
    return { value: month, label: formatMonth(month) }
  })
}

export function PartsForm({ staffId, month }: { staffId: string; month: string }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()

  return (
    <DraftForm<PartInput, PartOutput>
      target={{ brandId: brand.id, formName: 'salary_components', recordId: staffId }}
      rules={partRules}
      labels={labels}
      describe={{
        starts_month: formatMonth,
        base: (typed) => formatRupiah(Number(typed)),
        allowances: describeRows,
        fixed_deductions: describeRows,
      }}
      load={async () =>
        fromItems(month, await listSalaryItems(client, brand.id, staffId, month))
      }
      save={(values, draft) => saveParts(client, brand.id, staffId, values, draft)}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({
          to: '/salaries/staff/$staffId',
          params: { staffId },
          replace: true,
        })
      }}
      total={(form) =>
        texts.perMonth.replace('{amount}', formatRupiah(sumParts(form.watch())))
      }
    >
      {({ control, register, formState: { errors } }) => (
        <>
          <Controller
            control={control}
            name="base"
            render={({ field, fieldState }) => (
              <MoneyField
                label={texts.base}
                error={fieldState.error?.message}
                {...field}
              />
            )}
          />
          <Controller
            control={control}
            name="allowances"
            render={({ field: { value, onChange } }) => (
              <PartRows
                title={texts.allowances}
                add={texts.addAllowance}
                hint={texts.allowanceHint}
                value={value}
                error={errors.allowances?.message}
                onChange={onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="fixed_deductions"
            render={({ field: { value, onChange } }) => (
              <PartRows
                title={texts.fixedDeductions}
                add={texts.addDeduction}
                hint={texts.deductionHint}
                value={value}
                error={errors.fixed_deductions?.message}
                onChange={onChange}
              />
            )}
          />
          <SelectField
            label={texts.startsMonth}
            hint={texts.startsHint}
            choices={monthChoices()}
            {...register('starts_month')}
          />
        </>
      )}
    </DraftForm>
  )
}
