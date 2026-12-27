import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.sewingCard
const showDay = (value: unknown) => formatDay(String(value))

export const cardHistoryTables: HistoryTables = {
  sewing_cards: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      size_id: { label: messages.size.title },
      taken_on: { label: texts.takenOn, show: showDay },
      worker_id: { label: messages.worker.kinds.sewing },
      sewing_workshop_id: { label: messages.workshop.title },
      wage_rate: { label: texts.wage, show: (value) => formatRupiah(Number(value)) },
      corrected_rate: {
        label: messages.correction.rate,
        show: (value) => formatRupiah(Number(value)),
      },
      handed_in_on: { label: texts.handedInOn, show: showDay },
      is_incomplete: { label: texts.isIncomplete },
      incomplete_note: { label: texts.incompleteNote },
      completed_on: { label: texts.completedOn, show: showDay },
      pays_on: { label: messages.payroll.week, show: showDay },
      print_count: { label: texts.printed },
      wage_payment_id: { label: texts.onSlip, isOnlyChange: true },
    },
    quiet: ['number', 'is_past', 'card_batch_id', 'corrected_on'],
  },
  inspections: {
    added: messages.inspection.added,
    removed: messages.inspection.removed,
    voided: messages.inspection.voided,
    columns: {
      round: { label: messages.inspection.roundShort },
      inspected_on: { label: messages.inspection.day, show: showDay },
      note: { label: messages.purchase.noteShort },
    },
  },
  sewing_card_items: {
    added: texts.itemAdded,
    removed: texts.itemRemoved,
    columns: {
      quantity: {
        label: messages.purchase.quantity,
        show: (value) => formatNumber(Number(value)),
      },
    },
    quiet: ['cutting_result_id'],
  },
}
