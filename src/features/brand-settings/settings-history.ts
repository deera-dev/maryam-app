import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.settings
const brand = messages.brandSettings
const summary = messages.dailySummary
const partNames: Record<string, string> = summary.parts
const idleTimes: Record<string, string> = brand.idleChoices
const documentNames: Record<string, string> = texts.documentNames

function nameParts(value: unknown) {
  const parts = Array.isArray(value) ? value : []
  return parts.map((part) => partNames[part] ?? String(part)).join(', ')
}

export const settingsHistoryTables: HistoryTables = {
  brands: {
    added: texts.brandAdded,
    removed: texts.brandRemoved,
    columns: { name: { label: brand.name }, subdomain: { label: texts.subdomain } },
  },
  brand_settings: {
    added: texts.settingsAdded,
    removed: texts.settingsRemoved,
    columns: {
      primary_color: { label: brand.color },
      address: { label: brand.address },
      whatsapp_number: { label: brand.whatsapp },
      document_footer: { label: brand.footer },
      session_timeout_minutes: {
        label: brand.idle,
        show: (value) => idleTimes[String(value)] ?? String(value),
      },
      sewing_day_limit: { label: brand.sewingDays },
      pay_day: { label: messages.salary.payDay },
      daily_notification_time: {
        label: summary.time,
        show: (value) => String(value).slice(0, 5).replace(':', '.'),
      },
      daily_summary_parts: { label: summary.chosenParts, show: nameParts },
    },
    quiet: ['logo_path', 'enabled_features'],
  },
  document_prefixes: {
    added: texts.prefixAdded,
    removed: texts.prefixRemoved,
    columns: {
      document_type: {
        label: texts.prefixFor,
        show: (value) => documentNames[String(value)] ?? String(value),
      },
      prefix: { label: texts.prefix },
    },
  },
  locations: {
    added: messages.location.added,
    removed: messages.location.removed,
    columns: {
      name: { label: messages.location.name },
      kind: {
        label: messages.location.kind,
        show: (value) =>
          messages.location.kinds[value as keyof typeof messages.location.kinds],
      },
      address: { label: messages.location.address },
    },
  },
  cash_accounts: {
    added: messages.cashAccount.added,
    removed: messages.cashAccount.removed,
    columns: {
      name: { label: messages.cashAccount.name },
      kind: {
        label: messages.cashAccount.kind,
        show: (value) =>
          messages.cashAccount.kinds[value as keyof typeof messages.cashAccount.kinds],
      },
      location_id: { label: messages.cashAccount.store },
    },
  },
  store_accounts: {
    added: messages.storeAccounts.added,
    removed: messages.storeAccounts.removed,
    columns: {
      transfer_account_id: { label: messages.storeAccounts.transfer },
      location_id: { label: messages.storeAccounts.store },
      qris_account_id: { label: messages.storeAccounts.qris },
    },
  },
  sizes: {
    added: messages.size.added,
    removed: messages.size.removed,
    columns: {
      name: { label: messages.size.name },
      sort_order: { label: messages.size.place },
    },
  },
}
