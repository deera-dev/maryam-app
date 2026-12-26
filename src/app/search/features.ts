import { isOpenTo, type PageRoles, type StaffBrand } from '@/shared/current-staff'
import type { IconName } from '@/shared/icons/shapes'
import { messages } from '@/shared/messages'
import type { PageLink } from '@/shared/records/role-only'
import { appPages, type PageId } from '../navigation/app-pages'
import { accountPlaces } from './account-places'
import { newRecordPlaces } from './new-record-places'
import { settingsFeatures } from './settings-features'

export type PlaceId = keyof typeof messages.search.places

export type Feature = PageLink & {
  id: PageId | PlaceId
  name: string
  oldNames?: readonly string[] | undefined
  about: string
  words: string
  icon: IconName
  roles: PageRoles | 'everyone'
  overlay?: string
}

const { pages: pageWords } = messages.search
const oldNames: Partial<Record<PageId, readonly string[]>> = messages.search.oldNames

function pageFeature(id: PageId): Feature {
  const { to, name, icon, roles } = appPages[id]
  return {
    id,
    to,
    name,
    icon,
    roles,
    oldNames: oldNames[id],
    about: messages.page[id],
    words: pageWords[id],
  }
}

export const allFeatures: Feature[] = [
  ...(Object.keys(appPages) as PageId[]).map(pageFeature),
  ...newRecordPlaces,
  ...settingsFeatures,
  ...accountPlaces,
]

export function openFeatures(brand: StaffBrand, isDeveloper: boolean) {
  return allFeatures.filter(
    ({ id, roles }) =>
      (roles === 'everyone' || isOpenTo(brand, roles)) &&
      (id !== 'doubleco' || isDeveloper),
  )
}
