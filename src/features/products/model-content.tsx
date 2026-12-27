import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { cuttingRecorders } from '@/shared/product-models/model-roles'
import { ArchiveButton } from '@/shared/records/archive-button'
import { RecordStamps } from '@/shared/records/record-stamps'
import { VoidRecord } from '@/shared/records/void-record'
import { Button } from '@/shared/ui/button'
import { ResultLines, UsageLines } from './model-lines'
import {
  archiveProductModel,
  getCuttingWage,
  type ProductModel,
  voidCutting,
} from './model-requests'
import { OrderOfCut } from './order-of-cut'

const texts = messages.productModel

type CuttingWage = { spreads: number; rate: number | null }

function describeWage({ spreads, rate }: CuttingWage) {
  return joinFacts([
    messages.cuttingWage.spreads.replace('{amount}', String(spreads)),
    rate !== null &&
      messages.productModelCost.eachIs.replace('{amount}', formatRupiah(rate)),
  ])
}

export function ModelContent({ model }: { model: ProductModel }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const wage = useQuery({
    queryKey: ['product_models', 'cutting-wage', model.id],
    queryFn: () => getCuttingWage(client, model.id),
  })
  const facts = [
    [messages.cutter.title, model.cutter_name],
    [messages.cutting.date, formatDay(model.cut_on)],
    [messages.cutting.mainFabric, model.main_fabric_name],
    [messages.cuttingWage.fieldShort, wage.data && describeWage(wage.data)],
    [messages.purchase.noteShort, model.note],
  ].filter(([, value]) => value)

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <p className="font-bold text-2xl">
        {messages.cutting.pieces.replace('{amount}', formatNumber(model.pieces))}
      </p>
      <dl className="panel flex flex-col gap-3 p-4">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="break-words font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {model.results.length > 0 ? (
        <>
          <ResultLines results={model.results} />
          <UsageLines usages={model.usages} />
        </>
      ) : (
        <div className="flex flex-col items-start gap-3">
          <p>{messages.pastModel.onlyCode}</p>
          {managesBrand(brand) && model.voided_at === null ? (
            <Button asChild variant="outline">
              <Link to="/stock/past-models/$modelId" params={{ modelId: model.id }}>
                {messages.pastModel.correct}
              </Link>
            </Button>
          ) : null}
        </div>
      )}
      <RecordStamps record={model} />
      {holdsRole(brand, cuttingRecorders) ? (
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/cutting">{texts.again}</Link>
          </Button>
          <OrderOfCut modelId={model.id} />
          {model.can_correct && model.results.length > 0 ? (
            <Button asChild variant="outline">
              <Link to="/products/$modelId/correct" params={{ modelId: model.id }}>
                {texts.correct}
              </Link>
            </Button>
          ) : null}
        </div>
      ) : null}
      {managesBrand(brand) && model.voided_at === null ? (
        <ArchiveButton
          archived={model.archived_at !== null}
          duplicateText={messages.error.generic}
          change={(archived) => archiveProductModel(client, model.id, archived)}
        />
      ) : null}
      {model.can_void ? (
        <VoidRecord
          name="void-cutting"
          title={texts.void}
          body={texts.voidBody}
          ownVoidUntil={model.own_void_until}
          change={(reason) => voidCutting(client, model.id, reason)}
        />
      ) : null}
    </div>
  )
}
