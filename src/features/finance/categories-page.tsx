import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { ArchivedBadge } from '@/shared/records/archived-badge'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { statusFilter } from '@/shared/records/status-filter'
import { Button } from '@/shared/ui/button'
import { type CashCategory, type CategorySort, listCategories } from './category-requests'

const texts = messages.cashCategory

const filters = [
  { id: 'kinds' as const, label: texts.kind, options: toOptions(texts.kinds) },
  {
    id: 'expense' as const,
    label: texts.expense,
    options: [{ value: 'yes', label: texts.expenses.yes }],
  },
  statusFilter,
]

const describe = ({ is_business_expense, is_automatic }: CashCategory) =>
  joinFacts([is_business_expense && texts.expense, is_automatic && texts.automatic])

const categoryTable: ListTable<CashCategory, CategorySort> = {
  label: texts.title,
  sort: 'name',
  name: ({ name }) => name,
  badge: ({ archived_at }) => (archived_at ? <ArchivedBadge /> : null),
  page: ({ id }) => ({
    to: '/finance/categories/$categoryId',
    params: { categoryId: id },
  }),
  columns: [
    { id: 'kind', label: texts.kind, text: ({ kind }) => texts.kinds[kind] },
    { id: 'about', label: messages.cash.about, text: describe },
  ],
}

export function CategoriesPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RoleOnly title={texts.title} roles="money">
      <ListScreen
        key={brand.id}
        screen="cash-categories"
        icon="label"
        title={texts.title}
        searchLabel={texts.search}
        sorts={texts.sorts}
        filters={filters}
        queryKey={['cash_categories', brand.id]}
        loadPage={(page) => listCategories(client, brand.id, page)}
        empty={texts.empty}
        table={categoryTable}
        action={
          <Button asChild className="sm:self-start">
            <Link to="/finance/categories/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        }
      >
        {(row) => (
          <Link
            to="/finance/categories/$categoryId"
            params={{ categoryId: row.id }}
            className={rowClasses}
          >
            <RecordRow
              name={row.name}
              detail={joinFacts([texts.kinds[row.kind], describe(row)])}
              archived={row.archived_at !== null}
            />
          </Link>
        )}
      </ListScreen>
    </RoleOnly>
  )
}
