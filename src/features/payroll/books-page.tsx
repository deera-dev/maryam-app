import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DateRange } from '@/shared/list/date-range'
import { messages } from '@/shared/messages'
import { a4Portrait, splitPages } from '@/shared/print/paper'
import { PrintPage } from '@/shared/print/print-page'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { type BookSearch, bookRange } from './book-search'
import { BookSheet } from './book-sheet'
import { payrollReaders } from './payroll-roles'
import { listWorkerBooks } from './report-requests'
import { WeekPrintState } from './use-week-print'

const texts = messages.payrollPrint
const weeksPerPage = 40

export function BooksPage() {
  return (
    <RoleOnly title={texts.books} roles={payrollReaders}>
      <Books />
    </RoleOnly>
  )
}

function Books() {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const search: BookSearch = useSearch({ strict: false })
  const { worker = '' } = search
  const range = bookRange(search)
  const books = useQuery({
    queryKey: ['payroll', 'books', brand.id, worker, range],
    queryFn: () => listWorkerBooks(client, brand.id, { worker, ...range }),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  })
  const back = worker ? (
    <BackLink to="/cash-advances/$workerId" params={{ workerId: worker }}>
      {messages.cashAdvance.book}
    </BackLink>
  ) : (
    <BackLink to="/payroll">{messages.payroll.title}</BackLink>
  )

  if (!books.data) return <WeekPrintState week={books} />
  return (
    <PrintPage
      title={texts.books}
      hint={books.data.length === 0 ? texts.noBooks : texts.booksPaper}
      printLabel={texts.print}
      paper={a4Portrait}
      back={back}
      controls={
        <DateRange
          label={texts.range}
          chosen={[range.from, range.until]}
          onChange={([from = '', until = '']) =>
            navigate({
              to: '/print/worker-books',
              search: {
                ...(worker ? { worker } : {}),
                ...(from ? { from } : {}),
                ...(until ? { until } : {}),
              },
              replace: true,
            })
          }
        />
      }
    >
      {books.data.flatMap((book) =>
        splitPages(book.weeks, weeksPerPage).map((weeks, page, pages) => (
          <BookSheet
            key={`${book.worker_id}-${weeks[0]?.pays_on}`}
            book={book}
            weeks={weeks}
            range={range}
            offset={page * weeksPerPage}
            isLast={page === pages.length - 1}
          />
        )),
      )}
    </PrintPage>
  )
}
