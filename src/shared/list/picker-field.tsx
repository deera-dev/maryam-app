import { ChevronDown } from 'lucide-react'
import { useId } from 'react'
import { cn } from '@/shared/cn'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { controlClasses, FieldFrame } from '@/shared/ui/field-frame'
import { Sheet } from '@/shared/ui/sheet'
import { PickerRows, type PickerRowsProps } from './picker-rows'

type PickerFieldProps<Row extends { id: string }> = PickerRowsProps<Row> & {
  name: string
  label: string
  chosen: string | null
  hint?: string | undefined
  error?: string | undefined
}

export function PickerField<Row extends { id: string }>(props: PickerFieldProps<Row>) {
  const { name, label, title, chosen, hint, error, picked, onPick } = props
  const id = useId()
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error}>
      <Sheet
        name={name}
        title={title}
        trigger={
          <button
            id={id}
            type="button"
            aria-invalid={!!error}
            aria-describedby={(error ?? hint) ? `${id}-note` : undefined}
            className={cn(
              controlClasses,
              'flex h-auto min-h-19 items-end justify-between gap-3 pt-9 pb-3 text-left',
            )}
          >
            <span
              className={cn('min-w-0 break-words', !chosen && 'text-muted-foreground')}
            >
              {chosen ?? title}
            </span>
            <ChevronDown aria-hidden className="mb-0.5 size-6 shrink-0 text-primary" />
          </button>
        }
      >
        {(close) => (
          <>
            <PickerRows
              {...props}
              onPick={(row) => {
                if (!picked) close()
                onPick(row)
              }}
            />
            {picked && picked.length > 0 ? (
              <Button className="sticky bottom-0 shrink-0" onClick={close}>
                {messages.list.finishPicking.replace(
                  '{amount}',
                  formatNumber(picked.length),
                )}
              </Button>
            ) : null}
          </>
        )}
      </Sheet>
    </FieldFrame>
  )
}
