import { createDirectory } from '@/shared/entry-table/directory'
import type { EntryColumn } from '@/shared/entry-table/entry-column'
import type { EntryRow } from '@/shared/entry-table/entry-rows'
import { messages } from '@/shared/messages'
import { workKinds } from '../worker-rules'
import type { KnownWorker } from './worker-sheet-requests'

const texts = messages.workerSheet
const words = messages.worker

export const kindChoices = createDirectory(
  workKinds.map((id) => ({ id, label: words.kinds[id] })),
)

export function buildWorkers(workers: KnownWorker[]) {
  return createDirectory(
    workers.map((worker) => ({ ...worker, label: worker.code, detail: worker.name })),
  )
}
export type KnownWorkers = ReturnType<typeof buildWorkers>

const plain = (text = '') => text.trim().toLowerCase()

function describe(row: EntryRow, workers: KnownWorkers) {
  const typed = row.code ?? ''
  if (!typed.trim()) return undefined
  const known = workers.find(typed)
  if (known) {
    return known.provider
      ? `${known.name}, ${known.provider} ${known.account_number}`
      : known.name
  }
  const namesake = workers.choices.find(
    ({ name }) => plain(name) === plain(row.name) && name,
  )
  return namesake
    ? texts.sameName.replace('{name}', namesake.name).replace('{code}', namesake.code)
    : texts.newWorker
}

export function sheetColumns(workers: KnownWorkers, isOwner: boolean): EntryColumn[] {
  return [
    {
      id: 'code',
      label: words.code,
      headings: ['Kode pekerja', 'No', 'Nomor', 'Kode penjahit'],
      kind: 'choice',
      isShort: true,
      directory: () => workers,
      detail: (row) => describe(row, workers),
    },
    {
      id: 'name',
      label: words.name,
      headings: ['Nama', 'Penjahit', 'Nama penjahit'],
      kind: 'text',
      mostLetters: 100,
    },
    {
      id: 'kind',
      label: words.kind,
      headings: ['Kerja', 'Bagian', 'Tugas'],
      kind: 'choice',
      isShort: true,
      directory: () => kindChoices,
    },
    {
      id: 'provider',
      label: words.provider,
      headings: ['Bank', 'Nama bank', 'Dompet', 'E-wallet'],
      kind: 'text',
      mostLetters: 60,
    },
    {
      id: 'number',
      label: words.accountNumber,
      headings: ['Rekening', 'No rekening', 'No rek', 'Norek'],
      kind: 'text',
      mostLetters: 40,
      isLong: true,
    },
    {
      id: 'holder',
      label: words.accountHolder,
      headings: ['AN', 'A/N', 'Nama rekening', 'Nama pemilik'],
      kind: 'text',
      mostLetters: 100,
    },
    ...(isOwner
      ? [
          {
            id: 'advance',
            label: texts.oldAdvance,
            headings: ['Kasbon', 'Sisa kasbon', 'Utang', 'Hutang', 'Saldo kasbon'],
            kind: 'money' as const,
            needsRoom: true,
          },
        ]
      : []),
  ]
}
