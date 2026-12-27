import { useSearch } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { a4Portrait, splitPages } from '@/shared/print/paper'
import { PrintPage } from '@/shared/print/print-page'
import { BackLink } from '@/shared/records/role-only'
import type { GuideSearch } from './guide-search'
import { GuideSheet, guidesPerSheet } from './guide-sheet'
import { openGuides } from './guides'
import { RoleField } from './role-field'
import { useGuideReader } from './use-guide-reader'

const texts = messages.guide

export function PrintGuidePage() {
  const { topic }: GuideSearch = useSearch({ strict: false })
  const { brand, role, title } = useGuideReader()
  const kept = role ? { role } : {}
  const open = openGuides(brand)
  const one = open.find(({ id }) => id === topic)
  const pages = splitPages(one ? [one] : open, guidesPerSheet)
  const heading = one ? texts.title : texts.sheetTitle.replace('{role}', title)

  return (
    <PrintPage
      title={one ? one.title : texts.print}
      hint={texts.paper}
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
      {pages.map((guides, place) => (
        <GuideSheet
          key={guides[0]?.id}
          guides={guides}
          title={heading}
          page={texts.page
            .replace('{page}', String(place + 1))
            .replace('{pages}', String(pages.length))}
        />
      ))}
    </PrintPage>
  )
}
