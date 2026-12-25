import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { canEditPrices } from './price-list-requests'
import { productFileRows } from './product-file'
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
  const pricing = useQuery({
    queryKey: ['can-edit-prices', brand.id],
    queryFn: () => canEditPrices(client, brand.id),
  })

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
      tools={
        pricing.data ? (
          <Button asChild variant="outline" size="sm">
            <Link to="/products/prices">{messages.priceList.title}</Link>
          </Button>
        ) : null
      }
      file={{ name: 'produk', toRows: productFileRows }}
      isGrid
    >
      {(product) => <ProductTile product={product} />}
    </ListScreen>
  )
}
