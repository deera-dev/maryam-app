import { doublecoPlace, settingsPlaces } from '@/features/brand-settings/settings-places'
import { messages } from '@/shared/messages'
import { nameLists } from '@/shared/records/name-lists'
import type { Feature } from './features'

export const settingsFeatures: Feature[] = [...settingsPlaces, doublecoPlace].map(
  (place) => ({
    ...place,
    words: messages.search.places[place.id],
    icon: 'label',
    roles: place.id === 'colors' ? nameLists.colors.roles : [],
  }),
)
