import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatRupiah } from '@/shared/format'
import { RecordRows } from '@/shared/list/record-rows'
import { pageSize } from '@/shared/list/use-rows'
import { messages } from '@/shared/messages'
import { VoidRecord } from '@/shared/records/void-record'
import { formatSupply } from '@/shared/supplies/supply-names'
import { listSupplyUsages, type SupplyUsage } from '@/shared/supplies/usage-queries'
import { Button } from '@/shared/ui/button'
import { type ProductModel, voidSupplyUsage } from './model-requests'

const texts = messages.supplyUsage

export function ModelSupplies({ model }: { model: ProductModel }) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <div className="flex max-w-xl flex-col gap-4">
      {managesBrand(brand) && model.voided_at === null ? (
        <Button asChild className="self-start">
          <Link to="/supplies/use" search={{ model: model.id }}>
            {texts.title}
          </Link>
        </Button>
      ) : null}
      <RecordRows
        label={texts.listTitle}
        empty={texts.empty}
        queryKey={['supplies', 'usages', brand.id, 'of-model', model.id]}
        loadPage={(after_id) =>
          listSupplyUsages(
            client,
            brand.id,
            { only_product_model_id: model.id },
            { after_id, page_size: pageSize },
          )
        }
      >
        {(usage) => <UsageRow usage={usage} />}
      </RecordRows>
    </div>
  )
}

function UsageRow({ usage }: { usage: SupplyUsage }) {
  const client = useClient()
  const facts = [formatDay(usage.used_on), usage.created_by_name, usage.note]

  return (
    <div className="flex flex-col items-start gap-1 py-3">
      <span className="max-w-full break-words font-bold text-lg">
        {usage.supply_name}
      </span>
      <span className="font-semibold">{formatSupply(usage.quantity, usage.unit)}</span>
      <span className="max-w-full break-words text-muted-foreground">
        {facts.filter(Boolean).join(' · ')}
      </span>
      {usage.sources.map((source) => (
        <Button key={source.purchase_id} asChild variant="link" size="inline">
          <Link to="/purchases/$purchaseId" params={{ purchaseId: source.purchase_id }}>
            {[
              source.document_number,
              formatSupply(source.quantity, usage.unit),
              source.total_price === null ? null : formatRupiah(source.total_price),
            ]
              .filter(Boolean)
              .join(' · ')}
          </Link>
        </Button>
      ))}
      {usage.can_void ? (
        <VoidRecord
          name={`void-usage-${usage.id}`}
          title={texts.void}
          body={texts.voidBody}
          ownVoidUntil={usage.own_void_until}
          change={(reason) => voidSupplyUsage(client, usage.id, reason)}
        />
      ) : null}
    </div>
  )
}
