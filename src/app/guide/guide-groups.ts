import type { StaffBrand } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { dailyGuides, type Guide, openGuides } from './guides'
import type { SectionId } from './sections'

export type GuideGroup = { id: SectionId | 'daily'; title: string; guides: Guide[] }

const { daily, sections } = messages.guide

export function sectionGroups(brand: StaffBrand): GuideGroup[] {
  const open = openGuides(brand)
  return (Object.entries(sections) as [SectionId, string][])
    .map(([id, title]) => ({
      id,
      title,
      guides: open.filter(({ section }) => section === id),
    }))
    .filter(({ guides }) => guides.length > 0)
}

export function guideGroups(brand: StaffBrand): GuideGroup[] {
  const everyDay: GuideGroup = { id: 'daily', title: daily, guides: dailyGuides(brand) }
  return [everyDay, ...sectionGroups(brand)].filter(({ guides }) => guides.length > 0)
}
