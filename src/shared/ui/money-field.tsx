import type { ComponentProps } from 'react'
import { formatNumber } from '@/shared/format'
import { FormField } from './form-field'

type MoneyFieldProps = Omit<
  ComponentProps<typeof FormField>,
  'value' | 'onChange' | 'type'
> & { value: string; onChange: (value: string) => void; mayBeZero?: boolean }

const longest = 13

export function MoneyField({ value, onChange, mayBeZero, ...props }: MoneyFieldProps) {
  return (
    <FormField
      {...props}
      inputMode="numeric"
      autoComplete="off"
      placeholder="Rp 0"
      value={value ? `Rp ${formatNumber(Number(value))}` : ''}
      onChange={({ target }) =>
        onChange(
          target.value
            .replace(/\D/g, '')
            .replace(mayBeZero ? /^0+(?=\d)/ : /^0+/, '')
            .slice(0, longest),
        )
      }
    />
  )
}
