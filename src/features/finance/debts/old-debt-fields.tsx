import { useMemo } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import type { Directory } from '@/shared/entry-table/directory'
import { EntryTable } from '@/shared/entry-table/entry-table'
import { MissingPanel } from '@/shared/entry-table/missing-panel'
import { keepRecords, removeRecord } from '@/shared/entry-table/new-records'
import type { EntryValue } from '@/shared/entry-table/use-line-actions'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { createNewSupplier, type NewSuppliers, readNewSuppliers } from './new-suppliers'
import { oldDebtColumns } from './old-debt-rows'
import { type OldDebtInput, type OldDebtOutput, readTypedDebts } from './old-debt-rules'

const texts = messages.openingDebt

type OldDebtForm = UseFormReturn<OldDebtInput, unknown, OldDebtOutput>
type OldDebtFieldsProps = { form: OldDebtForm; suppliers: Directory }

export function OldDebtFields({ form, suppliers }: OldDebtFieldsProps) {
  const { getValues, setValue, formState } = form
  const { problems, missing, added } = readTypedDebts(form.watch(), suppliers)
  const columns = useMemo(() => oldDebtColumns(suppliers), [suppliers])
  const value = useMemo<EntryValue>(
    () => ({
      read: () => form.getValues('rows'),
      write: (rows) =>
        form.setValue('rows', rows, { shouldValidate: form.formState.isSubmitted }),
    }),
    [form],
  )
  const shouldValidate = formState.isSubmitted
  const read = () => readNewSuppliers(getValues('new_suppliers'))
  const write = (next: NewSuppliers) =>
    setValue('new_suppliers', JSON.stringify(next), { shouldValidate })
  const known = readNewSuppliers(form.watch('new_suppliers'))
  const used = Object.entries(known).filter(([, { id }]) =>
    added.some((supplier) => supplier.id === id),
  )

  return (
    <>
      <p className="max-w-xl text-muted-foreground">{`${texts.hint} ${texts.noNumber}`}</p>
      <Controller
        control={form.control}
        name="rows"
        render={({ field, fieldState }) => (
          <EntryTable
            label={texts.table}
            columns={columns}
            content={field.value}
            value={value}
            problems={problems}
            showsMissing={formState.isSubmitted}
            error={fieldState.error?.message}
            note={null}
            focusRef={field.ref}
          />
        )}
      />
      <MissingPanel
        hint={texts.unknownSupplier}
        items={missing}
        onRegister={(keys) =>
          write(
            keepRecords(
              read(),
              missing.filter(({ key }) => keys.includes(key)),
              createNewSupplier,
            ),
          )
        }
      />
      {used.length > 0 ? (
        <section aria-label={texts.newSuppliers} className="panel px-5 py-5">
          <h2 className="title text-2xl">{texts.newSuppliers}</h2>
          <ul>
            {used.map(([key, { name }]) => (
              <li
                key={key}
                className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 border-b py-2 last:border-b-0"
              >
                <span className="min-w-0 break-words font-bold">{name}</span>
                <Button
                  variant="link"
                  size="inline"
                  aria-label={`${messages.entryTable.unregister} ${name}`}
                  onClick={() => write(removeRecord(read(), key))}
                >
                  {messages.entryTable.unregister}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {formState.errors.new_suppliers ? (
        <p role="alert" className="text-destructive">
          {formState.errors.new_suppliers.message}
        </p>
      ) : null}
    </>
  )
}
