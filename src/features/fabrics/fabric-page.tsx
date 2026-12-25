import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { fabricEditors, fabricName, fabricReaders } from '@/shared/fabrics/fabric-names'
import { getFabric } from '@/shared/fabrics/fabric-queries'
import { messages } from '@/shared/messages'
import { RecordPage } from '@/shared/records/record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { FabricForm } from './fabric-form'
import { fabricHistoryTables } from './fabric-history'
import { archiveFabric } from './fabric-requests'
import { FabricStock } from './fabric-stock'
import { LotsOfFabric } from './lots-of-fabric'

const texts = messages.fabric

export function FabricPage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const { fabricId = '' } = useParams({ strict: false })
  const load = async () => {
    const fabric = await getFabric(client, fabricId)
    return fabric && { ...fabric, name: fabricName(fabric) }
  }
  const fabric = useQuery({ queryKey: ['fabrics', 'detail', fabricId], queryFn: load })
  const stock = {
    id: 'stock',
    label: texts.stock,
    content: <FabricStock fabricId={fabricId} unit={fabric.data?.unit ?? 'yard'} />,
  }
  const lots = {
    id: 'lots',
    label: messages.fabricLot.short,
    content: <LotsOfFabric fabricId={fabricId} />,
  }

  return (
    <RecordPage
      key={fabricId}
      table="fabrics"
      recordId={fabricId}
      title={texts.title}
      listPage={{ to: '/fabrics' }}
      roles={fabricReaders}
      canEdit={holdsRole(brand, fabricEditors)}
      historyTables={fabricHistoryTables}
      duplicateText={texts.duplicateRestore}
      load={load}
      archive={(archived) => archiveFabric(client, fabricId, archived)}
      summary={<p className="text-muted-foreground">{fabric.data?.short_code}</p>}
      leadingTabs={[stock, lots]}
    >
      <FabricForm fabricId={fabricId} onSaved={() => refreshRecords(queryClient)} />
    </RecordPage>
  )
}
