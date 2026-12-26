import type { Save, SavedEntry } from '@/app/history/history-requests'
import { fakeSupabase, openApp, sampleBrand } from './fake-supabase'

export function savedEntry(changes: Partial<SavedEntry> = {}): SavedEntry {
  return {
    id: 1,
    entry_order: 1,
    source_table: 'suppliers',
    record_id: 'supplier',
    parent_id: null,
    salary_staff_id: null,
    document_number: null,
    form_name: null,
    first_data: null,
    action: 'update',
    before_data: { phone: '0811' },
    after_data: { phone: '0822' },
    hidden_columns: [],
    ...changes,
  }
}

export function savedOnce(changes: Partial<Save> = {}): Save {
  const entries = changes.entries ?? [savedEntry()]
  return {
    id: '1_supplier',
    occurred_at: '2026-12-26T07:20:00Z',
    staff_name: 'Rina Contoh',
    reason: null,
    device: 'Android, Chrome',
    permission_granted_by: null,
    permission_granted_at: null,
    entry_count: entries.length,
    names: { supplier: 'Toko Kain' },
    ...changes,
    entries,
  }
}

export function openHistory(saves: Save[], rest: SavedEntry[] = [], isOwner = true) {
  const server = fakeSupabase({
    brands: [sampleBrand({ roles: ['admin'], is_owner: isOwner })],
    answers: {
      'POST /rest/v1/rpc/list_history': () => [saves],
      'POST /rest/v1/rpc/list_history_people': () => [
        [
          { id: 'rina', name: 'Rina Contoh', made_changes: true, gave_permission: false },
          { id: 'om', name: 'Om Contoh', made_changes: true, gave_permission: true },
        ],
      ],
      'POST /rest/v1/rpc/list_history_entries': ({
        after_order,
      }: {
        after_order: number
      }) => [
        {
          entries: rest.filter(({ entry_order }) => entry_order > after_order),
          names: {},
        },
      ],
    },
  })
  server.keepSignedIn()
  return { server, user: openApp('/settings/history') }
}
