import { useSearch } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { a4Portrait } from '@/shared/print/paper'
import { PrintPage } from '@/shared/print/print-page'
import { BackLink } from '@/shared/records/role-only'
import { ContentsSheet } from './contents-sheet'
import { guideGroups } from './guide-groups'
import type { GuideSearch } from './guide-search'
import { GuideSheet } from './guide-sheet'
import { type Guide, openGuides } from './guides'
import { bindBook } from './printed-book'
import { RoleField } from './role-field'
import { useGuideReader } from './use-guide-reader'

const texts = messages.guide

function sectionsOn(guides: Guide[]) {
  return [...new Set(guides.map(({ section }) => texts.sections[section]))].join(', ')
}

export function PrintGuidePage() {
  const { topic }: GuideSearch = useSearch({ strict: false })
  const { brand, role, title } = useGuideReader()
  const kept = role ? { role } : {}
  const open = openGuides(brand)
  const one = open.find(({ id }) => id === topic)
  const book = bindBook(one ? [] : guideGroups(brand), one ? [one] : open)
  const paper = {
    title: one ? texts.title : texts.sheetTitle.replace('{role}', title),
    pages: book.pages,
  }

  return (
    <PrintPage
      title={one ? one.title : texts.print}
      hint={one ? texts.paperOne : texts.paper}
      printLabel={messages.payrollPrint.print}
      paper={a4Portrait}
      back={
        one ? (
          <BackLink to="/guide/$topicId" params={{ topicId: one.id }} search={kept}>
            {one.title}
          </BackLink>
        ) : (
          <BackLink to="/guide" search={kept}>
            {texts.title}
          </BackLink>
        )
      }
      controls={one ? undefined : <RoleField to="/print/guide" />}
    >
      {book.contents.map((groups, place) => (
        <ContentsSheet
          key={groups[0]?.id}
          {...paper}
          page={place + 1}
          groups={groups}
          pageOf={book.pageOf}
          role={role}
        />
      ))}
      {book.sheets.map((guides, place) => (
        <GuideSheet
          key={guides[0]?.id}
          {...paper}
          detail={sectionsOn(guides)}
          page={book.contents.length + place + 1}
          guides={guides}
        />
      ))}
    </PrintPage>
  )
}
