import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'
import { nameLists } from '@/shared/records/name-lists'
import { showFrom } from './production-tables'

const texts = messages.historyList
const showMillimeters = (value: unknown) =>
  texts.millimeters.replace('{amount}', String(value))

const nameTables: HistoryTables = Object.fromEntries(
  Object.entries(nameLists).map(
    ([
      list,
      {
        texts: { added, removed, name },
      },
    ]) => [list, { added, removed, columns: { name: { label: name } } }],
  ),
)

export const officeTables: HistoryTables = {
  ...nameTables,
  companies: {
    added: texts.companyAdded,
    removed: texts.companyRemoved,
    columns: { name: { label: texts.companyName } },
  },
  print_offsets: {
    added: texts.shiftSaved,
    removed: texts.shiftRemoved,
    columns: {
      paper: { label: messages.printing.paper, show: showFrom(messages.printing.papers) },
      top_mm: { label: texts.shiftTop, show: showMillimeters },
      left_mm: { label: texts.shiftLeft, show: showMillimeters },
    },
  },
}
