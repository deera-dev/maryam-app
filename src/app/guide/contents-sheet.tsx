import { Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { anchorOf, BookPage, type BookPageProps } from './book-page'
import type { GuideRole } from './daily-topics'
import type { GuideGroup } from './guide-groups'
import type { TopicId } from './sections'

type ContentsSheetProps = Omit<BookPageProps, 'children'> & {
  groups: GuideGroup[]
  pageOf: Map<TopicId, number>
  role: GuideRole | undefined
}

export function ContentsSheet({ groups, pageOf, role, ...page }: ContentsSheetProps) {
  return (
    <BookPage {...page}>
      <h2 className="font-bold text-[7mm] leading-tight">{messages.guide.contents}</h2>
      <div data-printed-contents className="min-h-0 flex-1 columns-2 gap-[8mm]">
        {groups.map(({ id, title, guides }) => (
          <section key={id} className="break-inside-avoid pb-[4mm]">
            <h3 className="border-current border-b-[0.2mm] pb-[1mm] font-bold text-[4mm] leading-tight">
              {title}
            </h3>
            <ul aria-label={title} className="flex flex-col pt-[1mm]">
              {guides.map((guide) => (
                <li key={guide.id}>
                  <Link
                    to="/print/guide"
                    search={role ? { role } : {}}
                    hash={anchorOf(guide.id)}
                    className="flex items-baseline gap-[1.5mm] py-[0.5mm] text-[3.4mm]"
                  >
                    <span>{guide.title}</span>
                    <span
                      aria-hidden
                      className="min-w-[4mm] flex-1 border-current border-b-[0.2mm] border-dotted"
                    />
                    <span className="font-bold tabular-nums">{pageOf.get(guide.id)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </BookPage>
  )
}
