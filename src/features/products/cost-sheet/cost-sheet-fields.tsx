import { ListPlus } from 'lucide-react'
import { useMemo } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import {
  type EntryRow,
  isBlankRow,
  mostRows,
  readRows,
  writeRows,
} from '@/shared/entry-table/entry-rows'
import { EntryTable } from '@/shared/entry-table/entry-table'
import type { EntryValue } from '@/shared/entry-table/use-line-actions'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { type ClothContext, clothColumns } from './cloth-columns'
import { findWithoutCloth } from './cloth-rows'
import { costColumns, findMissing } from './cost-rows'
import {
  type CostSheetInput,
  type CostSheetOutput,
  readCostSheet,
} from './cost-sheet-rules'

const texts = messages.costSheet

type CostSheetFieldsProps = {
  form: UseFormReturn<CostSheetInput, unknown, CostSheetOutput>
  known: ClothContext
}

function useTable(form: CostSheetFieldsProps['form'], field: keyof CostSheetInput) {
  return useMemo<EntryValue>(
    () => ({
      read: () => form.getValues(field),
      write: (rows) =>
        form.setValue(field, rows, { shouldValidate: form.formState.isSubmitted }),
    }),
    [form, field],
  )
}

function addRows(value: EntryValue, added: EntryRow[]) {
  const typed = readRows(value.read()).filter((row) => !isBlankRow(row))
  value.write(writeRows([...typed, ...added].slice(0, mostRows)))
}

export function CostSheetFields({ form, known }: CostSheetFieldsProps) {
  const { models } = known
  const typed = { rows: form.watch('rows'), fabrics: form.watch('fabrics') }
  const { amounts, cloth } = readCostSheet(typed, known)
  const columns = useMemo(() => costColumns(models), [models])
  const ofCloth = useMemo(() => clothColumns(known), [known])
  const rows = useTable(form, 'rows')
  const fabrics = useTable(form, 'fabrics')
  const missing = findMissing(readRows(typed.rows), models)
  const withoutCloth = findWithoutCloth(readRows(typed.fabrics), models)
  const { skipped } = amounts

  return (
    <>
      <p className="max-w-xl text-muted-foreground">{texts.hint}</p>
      <Controller
        control={form.control}
        name="rows"
        render={({ field, fieldState }) => (
          <EntryTable
            label={texts.table}
            columns={columns}
            content={field.value}
            value={rows}
            problems={amounts.problems}
            showsMissing={form.formState.isSubmitted}
            error={fieldState.error?.message}
            note={skipped > 0 ? texts.skipped.replace('{amount}', String(skipped)) : null}
            focusRef={field.ref}
            tools={
              <AddCodes
                text={texts.addMissing}
                amount={missing.length}
                onAdd={() =>
                  addRows(
                    rows,
                    missing.map(({ label }) => ({ model: label })),
                  )
                }
              />
            }
          />
        )}
      />
      <h2 className="title border-t pt-5 text-2xl">{texts.cloth}</h2>
      <p className="max-w-xl text-muted-foreground">{texts.clothHint}</p>
      <Controller
        control={form.control}
        name="fabrics"
        render={({ field, fieldState }) => (
          <EntryTable
            label={texts.cloth}
            columns={ofCloth}
            content={field.value}
            value={fabrics}
            problems={cloth.problems}
            showsMissing={form.formState.isSubmitted}
            error={fieldState.error?.message}
            note={null}
            focusRef={field.ref}
            tools={
              <AddCodes
                text={texts.addWithoutCloth}
                amount={withoutCloth.length}
                onAdd={() =>
                  addRows(
                    fabrics,
                    withoutCloth.map(({ label, fabric_name }) => ({
                      model: label,
                      part: messages.productModelCost.fabric,
                      name: fabric_name,
                    })),
                  )
                }
              />
            }
          />
        )}
      />
    </>
  )
}

type AddCodesProps = { text: string; amount: number; onAdd: () => void }

function AddCodes({ text, amount, onAdd }: AddCodesProps) {
  if (amount === 0) return null
  return (
    <Button variant="outline" size="sm" onClick={onAdd}>
      <ListPlus aria-hidden className="size-5" />
      {text.replace('{amount}', String(amount))}
    </Button>
  )
}
