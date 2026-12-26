import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatNumber } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { listModelsToSew } from './model-requests'
import { modelTable } from './model-table'
import { sewingReaders, sewingStaff } from './sewing-roles'

const texts = messages.sewing

type Counts = { uncarded: number; at_sewers: number; handed_in: number }

function describeCounts({ uncarded, at_sewers, handed_in }: Counts) {
  return [
    [uncarded, texts.uncarded] as const,
    [at_sewers, texts.atSewers] as const,
    [handed_in, texts.handedIn] as const,
  ]
    .filter(([amount]) => amount > 0)
    .map(([amount, text]) => text.replace('{amount}', formatNumber(amount)))
    .join(' · ')
}

export function ModelsToSewPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RoleOnly title={texts.title} roles={sewingReaders}>
      <ListScreen
        key={brand.id}
        screen="models-to-sew"
        icon="needle"
        title={texts.title}
        searchLabel={messages.productModel.search}
        sorts={texts.sorts}
        filters={[{ id: 'cards', label: texts.cards, options: toOptions(texts.filters) }]}
        queryKey={['sewing_cards', 'models', brand.id]}
        loadPage={(page) => listModelsToSew(client, brand.id, page)}
        empty={texts.empty}
        action={
          holdsRole(brand, sewingStaff) ? (
            <Button asChild>
              <Link to="/sewing/cards/new">
                <Plus aria-hidden className="size-5" />
                {messages.manyCards.title}
              </Link>
            </Button>
          ) : null
        }
        table={modelTable}
      >
        {(model) => (
          <Link
            to="/sewing/$modelId"
            params={{ modelId: model.id }}
            className={rowClasses}
          >
            <RecordRow name={model.code} detail={describeCounts(model)} />
          </Link>
        )}
      </ListScreen>
    </RoleOnly>
  )
}
