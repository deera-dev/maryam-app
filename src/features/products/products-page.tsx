import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { stockReaders } from '@/shared/stock/stock-roles'
import { listProducts } from './product-requests'
import { productReaders } from './product-roles'
import { ProductTile } from './product-tile'
import { StockLinks } from './stock-links'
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
      top={holdsRole(brand, stockReaders) ? <StockLinks /> : null}
    >
      {(product) => <ProductTile product={product} />}
    </ListScreen>
  )
}
