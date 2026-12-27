import type { ComponentProps } from 'react'
import { formatNumber } from '@/shared/format'
import { FormField } from './form-field'

type MoneyFieldProps = Omit<
  ComponentProps<typeof FormField>,
  'value' | 'onChange' | 'type'
> & { value: string; onChange: (value: string) => void; mayBeZero?: boolean }

const longest = 13
const decimals = /[.,]\d{1,2}\s*$/

function readAmount(typed: string, mayBeZero: boolean) {
  return typed
    .replace(/\D/g, '')
    .replace(mayBeZero ? /^0+(?=\d)/ : /^0+/, '')
    .slice(0, longest)
}

export function MoneyField({
  value,
  onChange,
  mayBeZero = false,
  ...props
}: MoneyFieldProps) {
  return (
    <FormField
      {...props}
      inputMode="numeric"
      autoComplete="off"
      placeholder="Rp 0"
      value={value ? `Rp ${formatNumber(Number(value))}` : ''}
      onChange={({ target }) => onChange(readAmount(target.value, mayBeZero))}
      onPaste={(event) => {
        const pasted = event.clipboardData.getData('text')
        if (!decimals.test(pasted)) return
        event.preventDefault()
        onChange(readAmount(pasted.replace(decimals, ''), mayBeZero))
      }}
    />
  )
}
