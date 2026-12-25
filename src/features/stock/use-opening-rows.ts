import { useMemo } from 'react'
import { type EntryRow, readRows, writeRows } from '@/shared/entry-table/entry-rows'
import type { EntryValue, RowEvents } from '@/shared/entry-table/use-line-actions'
import type { OpeningForm } from './opening-fields'
import type { OpeningDirectory, StockedModel } from './opening-sheet'

export function expandModel(model: StockedModel, row: EntryRow = {}): EntryRow[] {
  const named = { ...row, model: model.label }
  if (!model.isCut || row.color) return [named]
  return model.colorways.choices.map(({ label }) => ({ ...named, color: label }))
}

export function useOpeningRows(form: OpeningForm, directory: OpeningDirectory) {
  return useMemo(() => {
    const value: EntryValue = {
      read: () => form.getValues('rows'),
      write: (rows) =>
        form.setValue('rows', rows, { shouldValidate: form.formState.isSubmitted }),
    }
    const events: RowEvents = {
      onChoose(place, column, choice) {
        const model =
          column === 'model' &&
          directory.models.choices.find(({ id }) => id === choice.id)
        if (!model) return
        const rows = readRows(value.read())
        if (rows.filter((row) => row.model === model.label).length !== 1) return
        rows.splice(place, 1, ...expandModel(model, rows[place]))
        value.write(writeRows(rows))
      },
    }
    return { value, events }
  }, [form, directory])
}
