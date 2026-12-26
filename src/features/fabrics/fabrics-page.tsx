import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { fabricEditors, fabricName, fabricReaders } from '@/shared/fabrics/fabric-names'
import { describeFabricPrice, priceOfColors } from '@/shared/fabrics/fabric-price'
import { listFabrics } from '@/shared/fabrics/fabric-queries'
import { formatNumber } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { statusFilter } from '@/shared/records/status-filter'
import { inUse, useChoices } from '@/shared/records/use-choices'
import { Button } from '@/shared/ui/button'
import { fabricFileRows } from './fabric-file'
import { fabricTable } from './fabric-table'

const texts = messages.fabric

export function FabricsPage() {
  return (
    <RoleOnly title={texts.title} roles={fabricReaders}>
      <FabricList />
    </RoleOnly>
  )
}

function FabricList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const types = useChoices('fabric_types')
  const suppliers = useChoices('suppliers')
  const colors = useChoices('colors')
  const canEdit = holdsRole(brand, fabricEditors)

  return (
    <ListScreen
      key={brand.id}
      screen="fabrics"
      icon="foldedFabric"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={[
        { id: 'stock', label: texts.stock, options: toOptions(texts.stockLevels) },
        { id: 'types', label: texts.type, options: inUse(types.data) },
        { id: 'colors', label: messages.color.title, options: inUse(colors.data) },
        { id: 'suppliers', label: texts.supplier, options: inUse(suppliers.data) },
        { id: 'units', label: texts.unit, options: toOptions(texts.units) },
        statusFilter,
      ]}
      queryKey={['fabrics', brand.id]}
      loadPage={(page) => listFabrics(client, brand.id, page)}
      empty={texts.empty}
      table={fabricTable}
      file={{ name: 'bahan', toRows: fabricFileRows }}
      tools={
        canEdit ? (
          <Button asChild variant="outline" size="sm">
            <Link to="/fabrics/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        ) : null
      }
    >
      {(row) => (
        <Link
          to="/fabrics/$fabricId"
          params={{ fabricId: row.id }}
          className={rowClasses}
        >
          <RecordRow
            name={fabricName(row)}
            code={row.short_code}
            detail={describeFabricPrice(priceOfColors(row.colors), row.unit)}
            amount={{
              value: formatNumber(row.remaining),
              unit: texts.units[row.unit].toLowerCase(),
            }}
            archived={row.archived_at !== null}
          />
        </Link>
      )}
    </ListScreen>
  )
}
