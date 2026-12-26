import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.worker

export const workerHistoryTables: HistoryTables = {
  workers: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      code: { label: texts.code },
      name: { label: texts.name },
      does_sewing: { label: texts.kinds.sewing },
      does_cutting: { label: texts.kinds.cutting },
      does_finishing: { label: texts.kinds.finishing },
      makes_samples: { label: texts.kinds.samples },
      phone: { label: texts.phone },
      note: { label: texts.noteShort },
    },
  },
  worker_payment_accounts: {
    added: texts.accountAdded,
    removed: texts.accountRemoved,
    columns: {
      kind: {
        label: texts.account,
        show: (value) => texts.accountKinds[value as keyof typeof texts.accountKinds],
      },
      provider: { label: texts.provider },
      account_number: { label: texts.accountNumber },
      account_holder: { label: texts.accountHolder },
      replaced_at: { label: texts.accountReplaced, labelOnly: true },
    },
  },
}
