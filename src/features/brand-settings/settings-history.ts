import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.settings
const brand = messages.brandSettings
const idleTimes: Record<string, string> = brand.idleChoices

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
    },
  },
  document_prefixes: {
    added: texts.prefixAdded,
    removed: texts.prefixRemoved,
    columns: { prefix: { label: texts.prefix } },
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
  sizes: {
    added: messages.size.added,
    removed: messages.size.removed,
    columns: {
      name: { label: messages.size.name },
      sort_order: { label: messages.size.place },
    },
  },
}
