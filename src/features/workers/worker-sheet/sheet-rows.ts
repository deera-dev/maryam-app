import {
  addProblem,
  type EntryRow,
  isBlankRow,
  mostRows,
  type RowProblems,
  readRows,
} from '@/shared/entry-table/entry-rows'
import { workerCode } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import type { WorkKind } from '../worker-rules'
import { type KnownWorkers, kindChoices } from './sheet-columns'

const texts = messages.workerSheet
const highest = 100_000_000_000
const wallets = ['dana', 'ovo', 'gopay', 'shopeepay', 'linkaja']

export type EnteredWorker = {
  worker_id: string | null
  code?: string
  name?: string
  work_kind?: WorkKind
  account_kind?: 'bank' | 'e_wallet'
  provider?: string
  account_number?: string
  account_holder?: string
  old_advance?: number
}

type Known = KnownWorkers['choices'][number] | undefined
type Report = (column: string, text: string, isMissing?: boolean) => void

const cell = (row: EntryRow, id: string) => row[id]?.trim() ?? ''

function kindOfAccount(provider: string) {
  const name = provider.toLowerCase().replace(/[^a-z]/g, '')
  return wallets.includes(name) ? 'e_wallet' : 'bank'
}

function readAccount(row: EntryRow, known: Known, report: Report) {
  const [provider, number, holder] = ['provider', 'number', 'holder'].map((id) =>
    cell(row, id),
  ) as [string, string, string]
  if (!provider && !number && !holder) return {}
  const digits = number.replace(/\D/g, '')
  if (!provider) report('provider', messages.check.required, true)
  if (!number) report('number', messages.check.required, true)
  else if (!/^[\d .-]+$/.test(number) || digits.length < 5 || digits.length > 30) {
    report('number', messages.worker.checkAccountNumber)
  }
  return {
    account_kind: kindOfAccount(provider),
    provider,
    account_number: digits,
    account_holder: holder || known?.name || cell(row, 'name'),
  } as const
}

function readNewWorker(row: EntryRow, report: Report) {
  const code = workerCode.safeParse(cell(row, 'code'))
  const name = cell(row, 'name')
  const kind = cell(row, 'kind') ? kindChoices.find(cell(row, 'kind')) : { id: 'sewing' }
  if (!code.success) report('code', code.error.issues[0]?.message ?? messages.check.code)
  if (!name) report('name', messages.check.required, true)
  if (!kind) report('kind', messages.entryTable.unknown)
  return { code: code.data ?? '', name, work_kind: (kind?.id ?? 'sewing') as WorkKind }
}

function checkKnownWorker(row: EntryRow, known: NonNullable<Known>, report: Report) {
  const name = cell(row, 'name')
  const kind = kindChoices.find(cell(row, 'kind'))
  if (name && name.toLowerCase() !== known.name.toLowerCase()) {
    report('name', texts.otherName.replace('{name}', known.name))
  }
  if (cell(row, 'kind') && !(kind && known[kind.id])) {
    report('kind', texts.otherWork.replace('{name}', known.name))
  }
}

export function readWorkers(content: string, workers: KnownWorkers) {
  const problems: RowProblems = {}
  const entered: EnteredWorker[] = []
  const codes = new Set<string>()
  let skipped = 0

  readRows(content).forEach((row, place) => {
    if (isBlankRow(row)) return
    const report: Report = (column, text, isMissing = false) =>
      addProblem(problems, place, column, { text, isMissing })
    const known = workers.find(cell(row, 'code'))
    const code = (known?.code ?? cell(row, 'code')).toUpperCase()
    if (!code) {
      report('code', messages.check.required, true)
      return
    }
    if (codes.has(code)) report('code', texts.twice)
    codes.add(code)

    const account = readAccount(row, known, report)
    const advance = Number(cell(row, 'advance') || '0')
    if (!(advance >= 0 && advance <= highest)) {
      report('advance', messages.purchase.checkPrice)
    }
    if (advance > 0 && known?.has_old_advance) report('advance', texts.hasOldAdvance)
    const owed = advance > 0 ? { old_advance: advance } : {}

    if (!known) {
      entered.push({
        worker_id: null,
        ...readNewWorker(row, report),
        ...account,
        ...owed,
      })
      return
    }
    checkKnownWorker(row, known, report)
    if (account.provider || advance > 0) {
      entered.push({ worker_id: known.id, ...account, ...owed })
    } else skipped += 1
  })

  return { problems, entered, skipped }
}

export function findWithoutAccount(rows: EntryRow[], workers: KnownWorkers) {
  const listed = new Set(rows.map(({ code = '' }) => workers.find(code)?.id))
  const room = mostRows - rows.filter((row) => !isBlankRow(row)).length
  return workers.choices
    .filter(({ id, provider }) => !provider && !listed.has(id))
    .slice(0, Math.max(room, 0))
}
