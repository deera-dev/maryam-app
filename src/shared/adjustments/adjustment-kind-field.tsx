import { Link } from '@tanstack/react-router'
import type { ComponentProps } from 'react'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { inUse, useChoices } from '@/shared/records/use-choices'
import { Button } from '@/shared/ui/button'
import { SelectField } from '@/shared/ui/select-field'

type AdjustmentKindFieldProps = Omit<
  ComponentProps<typeof SelectField>,
  'label' | 'choices'
> & { direction: string; value: string }

const lists = {
  addition: { list: 'addition_kinds', texts: messages.additionKind },
  deduction: { list: 'deduction_kinds', texts: messages.deductionKind },
} as const

export function AdjustmentKindField({ direction, ...field }: AdjustmentKindFieldProps) {
  const { brand } = useCurrentStaff()
  const { list, texts } = lists[direction === 'deduction' ? 'deduction' : 'addition']
  const { data } = useChoices(list)

  return (
    <div className="flex flex-col items-start gap-2 *:first:w-full">
      <SelectField
        label={texts.title}
        choices={[
          { value: '', label: messages.form.choose },
          ...inUse(data, field.value),
        ]}
        {...field}
      />
      {managesBrand(brand) ? (
        <Button asChild variant="link" size="inline" className="px-5">
          <Link to="/settings/names/$list" params={{ list }}>
            {texts.add}
          </Link>
        </Button>
      ) : null}
    </div>
  )
}
