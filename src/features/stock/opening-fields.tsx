import { useMemo } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { EntryTable } from '@/shared/entry-table/entry-table'
import { messages } from '@/shared/messages'
import { inUse } from '@/shared/records/use-choices'
import { formatPieces } from '@/shared/stock/stock-lines'
import { useStockLocations } from '@/shared/stock/use-stock-locations'
import { SelectField } from '@/shared/ui/select-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { MissingCodes } from './missing-codes'
import { openingColumns } from './opening-columns'
import { type OpeningInput, type OpeningOutput, readTypedOpenings } from './opening-rules'
import type { OpeningDirectory } from './opening-sheet'
import { useOpeningRows } from './use-opening-rows'

const texts = messages.openingStock

export type OpeningForm = UseFormReturn<OpeningInput, unknown, OpeningOutput>
type OpeningFieldsProps = { form: OpeningForm; directory: OpeningDirectory }

export function OpeningFields({ form, directory }: OpeningFieldsProps) {
  const { register, control, formState } = form
  const locations = useStockLocations()
  const read = readTypedOpenings(form.watch(), directory)
  const { value, events } = useOpeningRows(form, directory)
  const columns = useMemo(() => openingColumns(directory), [directory])

  return (
    <>
      <div className="w-full max-w-md">
        <SelectField
          label={messages.location.title}
          error={formState.errors.location_id?.message}
          choices={[{ value: '', label: messages.form.choose }, ...inUse(locations.data)]}
          {...register('location_id')}
        />
      </div>
      <p className="max-w-xl text-muted-foreground">{texts.hint}</p>
      <Controller
        control={control}
        name="rows"
        render={({ field, fieldState }) => (
          <EntryTable
            label={texts.table}
            columns={columns}
            content={field.value}
            value={value}
            problems={read.problems}
            showsMissing={formState.isSubmitted}
            error={fieldState.error?.message}
            note={
              read.skipped > 0
                ? messages.entryTable.skipped.replace('{amount}', String(read.skipped))
                : null
            }
            focusRef={field.ref}
            {...events}
          />
        )}
      />
      <MissingCodes form={form} read={read} />
      <div className="w-full max-w-md">
        <TextAreaField
          label={messages.purchase.note}
          error={formState.errors.note?.message}
          {...register('note')}
        />
      </div>
    </>
  )
}

export function OpeningTotal({ form, directory }: OpeningFieldsProps) {
  const { openings, total } = readTypedOpenings(form.watch(), directory)
  return (
    <>
      <span className="font-semibold">
        {texts.count.replace('{amount}', String(openings.length))}
      </span>
      <span className="title break-words text-2xl">{formatPieces(total)}</span>
    </>
  )
}
