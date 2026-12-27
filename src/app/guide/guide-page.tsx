import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { Printer } from 'lucide-react'
import { useCallback } from 'react'
import { SearchField } from '@/shared/list/search-field'
import { messages } from '@/shared/messages'
import { BackLink } from '@/shared/records/role-only'
import { ScreenHeader } from '@/shared/screen-header'
import { Button } from '@/shared/ui/button'
import { Tabs } from '@/shared/ui/tabs'
import { findGuides, findQuestions, questionsOf } from './find-guides'
import { GuideGroup } from './guide-group'
import type { GuideSearch } from './guide-search'
import { dailyGuides, openGuides } from './guides'
import { QuestionList } from './question-list'
import { RoleField } from './role-field'
import type { SectionId } from './sections'
import { useGuideReader } from './use-guide-reader'

const texts = messages.guide
const sections = Object.entries(texts.sections) as [SectionId, string][]

export function GuidePage() {
  const navigate = useNavigate()
  const { q = '', role }: GuideSearch = useSearch({ strict: false })
  const changeSearch = useCallback(
    (next: string) =>
      navigate({
        to: '/guide',
        search: { ...(next ? { q: next } : {}), ...(role ? { role } : {}) },
        replace: true,
        resetScroll: false,
      }),
    [navigate, role],
  )

  return (
    <div className="flex flex-col gap-5 pb-6">
      <ScreenHeader
        title={texts.title}
        holdsSearch
        back={<BackLink to="/account">{messages.account.title}</BackLink>}
      >
        <p className="max-w-xl">{texts.about}</p>
      </ScreenHeader>
      <div className="mb-3">
        <SearchField label={texts.search} value={q} onChange={changeSearch} />
      </div>
      {q ? <FoundGuides text={q} /> : <AllGuides />}
    </div>
  )
}

function FoundGuides({ text }: { text: string }) {
  const { brand, role } = useGuideReader()
  const open = openGuides(brand)
  const guides = findGuides(open, text)
  const questions = findQuestions(open, text)
  if (guides.length + questions.length === 0) {
    return (
      <div role="status" className="flex flex-col gap-1 px-3">
        <p className="font-bold text-lg">{texts.nothing}</p>
        <p className="text-muted-foreground">{texts.nothingHint}</p>
      </div>
    )
  }
  return (
    <>
      <GuideGroup title={texts.howTo} guides={guides} role={role} />
      <QuestionList
        key={text}
        title={texts.questions}
        questions={questions}
        isOpen
        role={role}
      />
    </>
  )
}

function AllGuides() {
  const { brand, role } = useGuideReader()
  const open = openGuides(brand)
  const inSection = (section: SectionId) =>
    open.filter((guide) => guide.section === section)

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:*:first:min-w-72">
        <RoleField to="/guide" />
        <Button asChild variant="outline" className="self-start sm:self-auto">
          <Link to="/print/guide" search={role ? { role } : {}}>
            <Printer aria-hidden className="size-5" />
            {texts.print}
          </Link>
        </Button>
      </div>
      <Tabs
        tabs={[
          {
            id: 'how-to',
            label: texts.howTo,
            content: (
              <div className="flex flex-col gap-5">
                <GuideGroup title={texts.daily} guides={dailyGuides(brand)} role={role} />
                {sections.map(([section, title]) => (
                  <GuideGroup
                    key={section}
                    title={title}
                    guides={inSection(section)}
                    role={role}
                  />
                ))}
              </div>
            ),
          },
          {
            id: 'questions',
            label: texts.questions,
            content: (
              <div className="flex flex-col gap-5">
                {sections.map(([section, title]) => (
                  <QuestionList
                    key={section}
                    title={title}
                    questions={questionsOf(inSection(section))}
                    role={role}
                  />
                ))}
              </div>
            ),
          },
        ]}
      />
    </>
  )
}
