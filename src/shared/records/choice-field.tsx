import {
  type Control,
  Controller,
  type FieldPath,
  type FieldValues,
} from 'react-hook-form'
import { messages } from '@/shared/messages'
import { SelectField } from '@/shared/ui/select-field'
import { type ChoiceTable, inUse, useChoices } from './use-choices'

type ChoiceFieldProps<Values extends FieldValues, Output> = {
  table: ChoiceTable
  label: string
  hint?: string
  control: Control<Values, unknown, Output>
  name: FieldPath<Values>
}

export function ChoiceField<Values extends FieldValues, Output>({
  table,
  label,
  hint,
  control,
  name,
}: ChoiceFieldProps<Values, Output>) {
  const choices = useChoices(table)
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <SelectField
          label={label}
          hint={hint}
          error={fieldState.error?.message}
          choices={[
            { value: '', label: messages.form.choose },
            ...inUse(choices.data, field.value),
          ]}
          {...field}
        />
      )}
    />
  )
}
