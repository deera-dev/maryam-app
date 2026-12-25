import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { cuttingRecorders } from '@/shared/product-models/model-roles'
import { RoleOnly } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { listProducts } from './product-requests'
import { productReaders } from './product-roles'
import { ProductTile } from './product-tile'
import { useProductFilters } from './use-product-filters'

const texts = messages.product

export function ProductsPage() {
  return (
    <RoleOnly title={texts.title} roles={productReaders}>
      <ProductList />
    </RoleOnly>
  )
}

function ProductList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const filters = useProductFilters()

  return (
    <ListScreen
      key={brand.id}
      screen="products"
      icon="gown"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={filters}
      queryKey={['products', brand.id]}
      loadPage={(page) => listProducts(client, brand.id, page)}
      empty={texts.empty}
      isGrid
      action={
        holdsRole(brand, cuttingRecorders) ? (
          <Button asChild className="sm:self-start">
            <Link to="/cutting">
              <Plus aria-hidden className="size-5" />
              {messages.cutting.title}
            </Link>
          </Button>
        ) : null
      }
    >
      {(product) => <ProductTile product={product} />}
    </ListScreen>
  )
}
