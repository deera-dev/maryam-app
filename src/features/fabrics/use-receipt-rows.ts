import { useMemo } from 'react'
import { type EntryRow, readRows, writeRows } from '@/shared/entry-table/entry-rows'
import type { EntryValue, RowEvents } from '@/shared/entry-table/use-line-actions'
import type { FabricChoice, FabricDirectory } from './fabric-directory'
import type { ReceiptForm } from './receipt-table'

export function fillPrices(rows: EntryRow[], fabric: string, price: string, from = 0) {
  return rows.map((row, place) =>
    place >= from && row.fabric === fabric && !row.price ? { ...row, price } : row,
  )
}

export function useRowsValue(form: ReceiptForm) {
  return useMemo<EntryValue>(
    () => ({
      read: () => form.getValues('rows'),
      write: (rows) =>
        form.setValue('rows', rows, { shouldValidate: form.formState.isSubmitted }),
    }),
    [form],
  )
}

export function useReceiptRows(
  value: EntryValue,
  fabrics: FabricDirectory,
  {
    isOpening,
    onFabric,
  }: { isOpening?: boolean; onFabric?: (known: FabricChoice) => void },
) {
  return useMemo<RowEvents>(
    () => ({
      onChoose(place, column, choice) {
        const fabric =
          column === 'fabric' && fabrics.choices.find(({ id }) => id === choice.id)
        if (!fabric) return
        const rows = readRows(value.read())
        const row = rows[place] ?? {}
        const isAlone = rows.filter((other) => other.fabric === fabric.label).length === 1
        if (isAlone && !row.color) {
          const everyColor = fabric.colors.choices.map(({ label }) => ({
            ...row,
            color: label,
          }))
          rows.splice(place, 1, ...(everyColor.length > 0 ? everyColor : [row]))
          value.write(writeRows(rows))
        }
        onFabric?.(fabric)
      },
      onLeave(place, column) {
        if (column !== 'price') return
        const rows = readRows(value.read())
        const { fabric = '', price = '' } = rows[place] ?? {}
        const priced = rows.filter((row) => row.fabric === fabric && row.price)
        const isWanted = !isOpening || priced.length === 1
        if (fabric && isWanted && Number(price) > 0) {
          value.write(writeRows(fillPrices(rows, fabric, price, isOpening ? place : 0)))
        }
      },
    }),
    [value, fabrics, isOpening, onFabric],
  )
}
