import { isOpenTo, type PageRoles, type StaffBrand } from '@/shared/current-staff'
import { allFeatures, type Feature } from '../search/features'
import { dailyTopicsOf, type GuideRole } from './daily-topics'
import { guideSections, type SectionId, type TopicId } from './sections'
import type { Topic } from './topic'

export type Guide = Omit<Topic, 'places' | 'roles'> & {
  id: TopicId
  section: SectionId
  features: Feature[]
  roles: PageRoles | 'everyone'
}

const features = new Map(allFeatures.map((feature) => [feature.id, feature]))

function toGuide(id: string, section: SectionId, topic: Topic): Guide {
  const { places, roles, ...texts } = topic
  const own = places.flatMap((place) => features.get(place) ?? [])
  return {
    ...texts,
    id: id as TopicId,
    section,
    features: own,
    roles: roles ?? own[0]?.roles ?? 'everyone',
  }
}

export const allGuides: Guide[] = (Object.keys(guideSections) as SectionId[]).flatMap(
  (section) =>
    Object.entries<Topic>(guideSections[section]).map(([id, topic]) =>
      toGuide(id, section, topic),
    ),
)

function isOpen(brand: StaffBrand, roles: PageRoles | 'everyone') {
  return roles === 'everyone' || isOpenTo(brand, roles)
}

export function openGuides(brand: StaffBrand) {
  return allGuides.filter(({ roles }) => isOpen(brand, roles))
}

export function dailyGuides(brand: StaffBrand) {
  const open = openGuides(brand)
  return dailyTopicsOf(brand).flatMap(
    (topic) => open.find(({ id }) => id === topic) ?? [],
  )
}

export function pageOfGuide({ features: own }: Guide, brand: StaffBrand) {
  return own.find(({ roles }) => isOpen(brand, roles))
}

export function brandAs(brand: StaffBrand, role: GuideRole): StaffBrand {
  const isOwner = role === 'owner'
  return {
    ...brand,
    is_owner: isOwner,
    roles: isOwner ? [] : [role],
    permissions:
      role === 'admin' || role === 'finance' ? ['view_cost', 'view_salary'] : [],
  }
}
