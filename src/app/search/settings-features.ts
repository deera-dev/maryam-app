import { doublecoPlace, settingsPlaces } from '@/features/brand-settings/settings-places'
import { printingStaff } from '@/features/print-settings/printing-roles'
import type { PageRoles } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { nameLists } from '@/shared/records/name-lists'
import type { Feature } from './features'

const openTo: Record<string, PageRoles> = {
  colors: nameLists.colors.roles,
  printing: printingStaff,
  fixedCosts: 'owner',
  standardCosts: 'set_cost',
  yearClosing: 'owner',
}

export const settingsFeatures: Feature[] = [...settingsPlaces, doublecoPlace].map(
  (place) => ({
    ...place,
    words: messages.search.places[place.id],
    icon: 'label',
    roles: openTo[place.id] ?? [],
  }),
)
