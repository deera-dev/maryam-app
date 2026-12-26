import type { LinkProps } from '@tanstack/react-router'
import type { ReactNode } from 'react'

type ColumnBase<Sort extends string> = { id: string; label: string; sort?: Sort }

export type TextColumn<Row, Sort extends string = string> = ColumnBase<Sort> & {
  text: (row: Row) => string | null | undefined
  isNamed?: boolean
  hasOwnLine?: boolean
  hasOwnColumn?: boolean
}

export type NumberColumn<Row, Sort extends string = string> = ColumnBase<Sort> & {
  amount: (row: Row) => number | null | undefined
  unit?: (row: Row) => string
  until?: (row: Row) => number | null
  missing?: (row: Row) => string | null
  isSigned?: boolean
  labelFor?: (rows: Row[]) => string
}

export type TableColumn<Row, Sort extends string = string> =
  TextColumn<Row, Sort> | NumberColumn<Row, Sort>

export type RowPage = Pick<LinkProps, 'to' | 'params' | 'search'>

export type ListTable<Row, Sort extends string = string> = {
  label: string
  sort?: Sort
  name: (row: Row) => string
  detail?: (row: Row) => string
  badge?: (row: Row) => ReactNode
  page?: (row: Row) => RowPage | null
  action?: (row: Row) => ReactNode
  lead?: ((row: Row) => ReactNode) | undefined
  columns: TableColumn<Row, Sort>[]
}

export function isNumberColumn<Row, Sort extends string>(
  column: TableColumn<Row, Sort>,
): column is NumberColumn<Row, Sort> {
  return 'amount' in column
}

export function hasOwnColumn<Row, Sort extends string>(column: TableColumn<Row, Sort>) {
  return isNumberColumn(column) || column.hasOwnColumn === true
}

export function filledColumns<Row, Sort extends string>(
  columns: TableColumn<Row, Sort>[],
  rows: Row[],
) {
  return columns.filter((column) =>
    rows.some((row) =>
      isNumberColumn(column)
        ? typeof column.amount(row) === 'number' || Boolean(column.missing?.(row))
        : Boolean(column.text(row)),
    ),
  )
}

export function joinFacts(facts: (string | null | false | undefined)[]) {
  return facts.filter(Boolean).join(' · ')
}
