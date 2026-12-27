import type { StaffBrand } from '@/shared/current-staff'
import { type Findable, findFeatures } from '../search/find-features'
import { type Guide, openGuides } from './guides'
import { withoutMarks } from './marked-text'

export type GuideQuestion = { id: string; guide: Guide; ask: string; answer: string }

export function questionsOf(guides: Guide[]): GuideQuestion[] {
  return guides.flatMap((guide) =>
    guide.questions.map(([ask, answer]) => ({
      id: `${guide.id} ${ask}`,
      guide,
      ask,
      answer,
    })),
  )
}

export function findGuides(guides: Guide[], text: string) {
  const known = guides.map((guide): Findable & { guide: Guide } => ({
    guide,
    name: guide.title,
    about: guide.features.map(({ name }) => name).join(' '),
    words: guide.features.map(({ words }) => words).join(' '),
  }))
  return findFeatures(known, text).map(({ guide }) => guide)
}

export function findQuestions(guides: Guide[], text: string) {
  const known = questionsOf(guides).map((question) => ({
    question,
    name: withoutMarks(question.ask),
    about: question.guide.title,
    words: withoutMarks(question.answer),
  }))
  return findFeatures(known, text).map(({ question }) => question)
}

const mostGuides = 3

export function guidesAbout(brand: StaffBrand, text: string) {
  const open = openGuides(brand)
  const asked = findQuestions(open, text).map(({ guide }) => guide)
  return [...new Set([...findGuides(open, text), ...asked])].slice(0, mostGuides)
}
