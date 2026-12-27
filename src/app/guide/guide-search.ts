import type { GuideRole } from './daily-topics'
import { dailyTopics } from './daily-topics'

export type GuideSearch = { q?: string; role?: GuideRole; topic?: string }

export const guideRoles = Object.keys(dailyTopics) as GuideRole[]

export function readGuideSearch(search: Record<string, unknown>): GuideSearch {
  const { q, role, topic } = search
  const known = guideRoles.find((name) => name === role)
  return {
    ...(typeof q === 'string' && q ? { q } : {}),
    ...(known ? { role: known } : {}),
    ...(typeof topic === 'string' && topic ? { topic } : {}),
  }
}
