import { Link } from '@tanstack/react-router'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { MissingPanel } from '@/shared/entry-table/missing-panel'
import { changeRecord, keepRecords, removeRecord } from '@/shared/entry-table/new-records'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import {
  checkCutDate,
  createNewColor,
  createOldCode,
  type OldCodes,
  readNewColors,
  readOldCodes,
} from './old-codes'
import type { OpeningForm } from './opening-fields'
import type { Openings } from './opening-rows'

const texts = messages.openingStock

type MissingCodesProps = { form: OpeningForm; read: Openings }

export function MissingCodes({ form, read }: MissingCodesProps) {
  const { brand } = useCurrentStaff()
  const { getValues, setValue, formState } = form
  const shouldValidate = formState.isSubmitted
  const { missingCodes, missingColors, usedCodes } = read
  const oldCodes = readOldCodes(form.watch('old_codes'))
  const latest = () => readOldCodes(getValues('old_codes'))
  const write = (next: OldCodes) =>
    setValue('old_codes', JSON.stringify(next), { shouldValidate })

  function register(keys: string[]) {
    const chosen = (items: typeof missingCodes, kind: string) =>
      items.filter(({ key }) => keys.includes(`${kind}:${key}`))
    write(keepRecords(latest(), chosen(missingCodes, 'code'), createOldCode))
    const colors = keepRecords(
      readNewColors(getValues('new_colors')),
      chosen(missingColors, 'color'),
      createNewColor,
    )
    setValue('new_colors', JSON.stringify(colors), { shouldValidate })
  }

  if (!managesBrand(brand)) return null
  return (
    <>
      <MissingPanel
        hint={texts.unknown}
        items={[
          ...missingCodes.map(({ key, label }) => ({ key: `code:${key}`, label })),
          ...missingColors.map(({ key, label }) => ({
            key: `color:${key}`,
            label: texts.unknownColor.replace('{color}', label),
          })),
        ]}
        onRegister={register}
      />
      {usedCodes.length > 0 ? (
        <fieldset className="panel min-w-0 px-5 pb-5">
          <legend className="title float-left w-full pt-5 pb-2 text-2xl">
            {texts.oldCodes}
          </legend>
          <p className="clear-both pb-4 text-muted-foreground">{texts.oldCodesHint}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {usedCodes.map((key) => (
              <div key={key} className="flex min-w-0 flex-col items-start gap-1">
                <div className="w-full">
                  <FormField
                    label={`${messages.cutting.date} ${oldCodes[key]?.code}`}
                    type="date"
                    max={today()}
                    value={oldCodes[key]?.cut_on ?? ''}
                    error={
                      shouldValidate
                        ? checkCutDate(oldCodes[key]?.cut_on ?? '')
                        : undefined
                    }
                    onChange={({ target }) =>
                      write(
                        changeRecord(latest(), key, { cut_on: target.value }, ['cut_on']),
                      )
                    }
                  />
                </div>
                <Button
                  variant="link"
                  size="inline"
                  onClick={() => write(removeRecord(latest(), key))}
                >
                  {messages.entryTable.unregister}
                </Button>
              </div>
            ))}
          </div>
        </fieldset>
      ) : null}
      {formState.errors.old_codes && usedCodes.length > 0 ? (
        <p role="alert" className="text-destructive">
          {formState.errors.old_codes.message}
        </p>
      ) : null}
      <Button asChild variant="link" size="inline" className="self-start">
        <Link to="/stock/past-models/new" state={{ comesBack: true }}>
          {texts.otherCode}
        </Link>
      </Button>
    </>
  )
}
