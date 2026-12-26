import { formatDayAndTime } from '@/shared/format'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { describePermission, describeSave, reasonOf, titleOf } from './describe-save'
import type { HistorySort, Save } from './history-requests'

const texts = messages.historyList
const linesInCell = 3

function describeInCell(save: Save) {
  const lines = describeSave(save).changes.flatMap((change) => change.lines)
  const shown = lines.slice(0, linesInCell).join('; ')
  return lines.length > linesInCell ? `${shown}; ...` : shown
}

export const historyTable: ListTable<Save, HistorySort> = {
  label: texts.record,
  name: (save) => titleOf(describeSave(save)),
  page: (save) => describeSave(save).page,
  columns: [
    { id: 'change', label: texts.change, text: describeInCell, hasOwnLine: true },
    { id: 'reason', label: texts.reason, text: reasonOf, hasOwnLine: true },
    {
      id: 'staff',
      label: texts.staff,
      text: ({ staff_name }) => staff_name ?? texts.app,
    },
    {
      id: 'day',
      label: texts.day,
      sort: 'newest',
      text: ({ occurred_at }) => formatDayAndTime(occurred_at),
    },
    { id: 'permission', label: texts.permission, text: describePermission },
  ],
}
