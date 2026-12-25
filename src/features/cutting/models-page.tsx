import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { listProductModels } from '@/shared/product-models/model-queries'
import { RoleOnly } from '@/shared/records/role-only'
import { inUse, useChoices } from '@/shared/records/use-choices'
import { Button } from '@/shared/ui/button'
import { listSizeChoices } from './cutting-requests'
import { cuttingRecorders, modelReaders } from './model-names'
import { ModelRow } from './model-row'

const texts = messages.productModel

export function ModelsPage() {
  return (
    <RoleOnly title={texts.title} roles={modelReaders}>
      <ModelList />
    </RoleOnly>
  )
}

function ModelList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const cutters = useChoices('cutters')
  const fabrics = useChoices('fabrics')
  const sizes = useQuery({
    queryKey: ['sizes', 'choices', brand.id],
    queryFn: () => listSizeChoices(client, brand.id),
  })

  return (
    <ListScreen
      key={brand.id}
      screen="product-models"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={[
        { id: 'dates', label: messages.cutting.date, options: [], isDates: true },
        { id: 'cutters', label: messages.cutter.title, options: inUse(cutters.data) },
        {
          id: 'sizes',
          label: messages.size.title,
          options: (sizes.data ?? []).map(({ id, name }) => ({ value: id, label: name })),
        },
        {
          id: 'statuses',
          label: messages.settings.statusLabel,
          options: toOptions(texts.statuses),
        },
        {
          id: 'fabrics',
          label: messages.cutting.mainFabric,
          options: inUse(fabrics.data),
        },
      ]}
      queryKey={['product_models', brand.id]}
      loadPage={(page) => listProductModels(client, brand.id, page)}
      empty={<p className="py-4">{texts.empty}</p>}
      action={
        holdsRole(brand, cuttingRecorders) ? (
          <Button asChild className="self-start">
            <Link to="/cutting">
              <Plus aria-hidden className="size-5" />
              {messages.cutting.title}
            </Link>
          </Button>
        ) : null
      }
    >
      {(model) => <ModelRow model={model} />}
    </ListScreen>
  )
}
