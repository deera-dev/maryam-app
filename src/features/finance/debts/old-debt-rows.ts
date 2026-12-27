import { type Directory, plainText } from '@/shared/entry-table/directory'
import type { EntryColumn } from '@/shared/entry-table/entry-column'
import {
  addProblem,
  isBlankRow,
  type RowProblems,
  readRows,
} from '@/shared/entry-table/entry-rows'
import type { MissingItem } from '@/shared/entry-table/missing-panel'
import { isDay } from '@/shared/entry-table/typed-dates'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { NewSuppliers } from './new-suppliers'

const texts = messages.openingDebt

export type OldDebt = {
  supplier_id: string
  document_number: string
  incurred_on: string
  due_date: string
  amount: number
}

export function oldDebtColumns(suppliers: Directory): EntryColumn[] {
  return [
    {
      id: 'supplier',
      label: texts.supplier,
      headings: ['Nama supplier', 'Vendor', 'Toko', 'Nama toko'],
      kind: 'choice',
      directory: () => suppliers,
      carriesDown: true,
    },
    {
      id: 'number',
      label: texts.number,
      headings: ['No', 'No nota', 'Nota', 'Nomor', 'No faktur', 'Faktur', 'Invoice'],
      kind: 'text',
      mostLetters: 50,
    },
    {
      id: 'date',
      label: texts.date,
      headings: ['Tanggal', 'Tgl', 'Tgl nota', 'Tanggal beli'],
      kind: 'date',
    },
    {
      id: 'due',
      label: texts.dueDate,
      headings: ['Tempo', 'Tgl jatuh tempo', 'Tanggal jatuh tempo', 'JT'],
      kind: 'date',
    },
    {
      id: 'amount',
      label: texts.amount,
      headings: ['Sisa', 'Sisa hutang', 'Utang', 'Hutang', 'Belum dibayar'],
      kind: 'money',
    },
  ]
}

export function readOldDebts(
  content: string,
  suppliers: Directory,
  newSuppliers: NewSuppliers,
) {
  const problems: RowProblems = {}
  const lines: OldDebt[] = []
  const missing = new Map<string, MissingItem>()
  const added = new Map<string, NewSuppliers[string]>()
  const numbers = new Set<string>()

  readRows(content).forEach((row, place) => {
    if (isBlankRow(row)) return
    const { supplier: typed = '', number = '', date = '', due = '' } = row
    const report = (column: string, text: string, isMissing = false) =>
      addProblem(problems, place, column, { text, isMissing })

    const key = plainText(typed)
    const known = suppliers.find(typed)
    const newSupplier = newSuppliers[key]
    const supplier = known ?? newSupplier
    if (!key) report('supplier', messages.check.choose, true)
    else if (!supplier) {
      missing.set(key, { key, label: typed.trim() })
      report('supplier', messages.entryTable.unlisted)
    } else if (!known && newSupplier) added.set(key, newSupplier)

    const document_number = number.trim()
    const taken = `${key}|${document_number.toLowerCase()}`
    if (document_number && numbers.has(taken)) report('number', texts.twice)
    numbers.add(taken)

    const wrongDate = (day: string, text: string) =>
      day && !isDay(day) ? messages.entryTable.checkDate : text
    const isPast = isDay(date) && date <= today()
    const isLater = isDay(due) && (!isDay(date) || due >= date)
    if (!isPast) report('date', wrongDate(date, texts.checkDate), !date)
    if (!isLater) report('due', wrongDate(due, texts.checkDueDate), !due)

    const amount = Number(row.amount ?? '')
    if (!(amount > 0)) report('amount', texts.checkAmount, !row.amount)
    if (supplier && !problems[place]) {
      lines.push({
        supplier_id: supplier.id,
        document_number,
        incurred_on: date,
        due_date: due,
        amount,
      })
    }
  })

  return {
    problems,
    lines,
    missing: [...missing.values()],
    added: [...added.values()],
  }
}

export type OldDebts = ReturnType<typeof readOldDebts>
