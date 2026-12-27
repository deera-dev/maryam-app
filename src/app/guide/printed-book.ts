import { splitPages } from '@/shared/print/paper'
import type { GuideGroup } from './guide-groups'
import type { Guide } from './guides'

const guidesPerPage = 4
const linesPerContentsPage = 76
const linesPerGroupTitle = 2

function splitContents(groups: GuideGroup[]) {
  const pages: GuideGroup[][] = []
  let left = 0
  for (const group of groups) {
    const lines = group.guides.length + linesPerGroupTitle
    if (lines > left) {
      pages.push([])
      left = linesPerContentsPage
    }
    pages.at(-1)?.push(group)
    left -= lines
  }
  return pages
}

export function bindBook(groups: GuideGroup[], guides: Guide[]) {
  const contents = splitContents(groups)
  const sheets = splitPages(guides, guidesPerPage)
  const pageOf = new Map(
    sheets.flatMap((sheet, place) =>
      sheet.map(({ id }) => [id, contents.length + place + 1] as const),
    ),
  )
  return { contents, sheets, pageOf, pages: contents.length + sheets.length }
}
