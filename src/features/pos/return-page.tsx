import { Link, useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { ReceiptPreview } from '@/shared/print/receipt/receipt-preview'
import { Facts } from '@/shared/records/facts'
import { OpenedDocument } from '@/shared/records/opened-document'
import { RecordStamps } from '@/shared/records/record-stamps'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { VoidRecord } from '@/shared/records/void-record'
import { GoodsList } from '@/shared/sale-goods/goods-list'
import { formatPieces } from '@/shared/stock/stock-lines'
import { Button } from '@/shared/ui/button'
import { StatusBadge } from '@/shared/ui/status-badge'
import { TotalPanel } from '@/shared/ui/total-panel'
import { OtherWayToPrint, PrintReceipt } from './print-receipt'
import { writeReturnReceipt } from './receipt-text'
import { getReturn, type SalesReturn, voidReturn } from './return-requests'
import { saleHistory } from './sale-history'
import { saleReaders, saleStaff } from './sale-roles'

const texts = messages.salesReturn

export function ReturnPage() {
  const client = useClient()
  const { returnId = '' } = useParams({ strict: false })
  return (
    <RoleOnly title={texts.title} roles={saleReaders}>
      <OpenedDocument
        table="sales_returns"
        group="sales"
        tables={saleHistory}
        recordId={returnId}
        load={() => getReturn(client, returnId)}
        back={<BackLink to="/sales/returns">{texts.title}</BackLink>}
        about={({ location_name, customer_name, voided_at }) => (
          <>
            <p>{[location_name, customer_name].filter(Boolean).join(' · ')}</p>
            {voided_at ? <StatusBadge status="voided" /> : null}
          </>
        )}
      >
        {(returned) => <ReturnContent returned={returned} />}
      </OpenedDocument>
    </RoleOnly>
  )
}

function ReturnContent({ returned }: { returned: SalesReturn }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const isVoided = returned.voided_at !== null
  const write = writeReturnReceipt(returned)
  const receiptPage = {
    to: '/print/returns/$returnId',
    params: { returnId: returned.id },
  } as const
  return (
    <>
      <TotalPanel label={texts.moneyBack} total={formatRupiah(returned.total)} />
      <div className="flex flex-wrap gap-2">
        {holdsRole(brand, saleStaff) && !isVoided ? (
          <Button asChild>
            <Link to="/sales/new">{texts.sellInstead}</Link>
          </Button>
        ) : null}
        {isVoided ? null : <PrintReceipt write={write} page={receiptPage} />}
      </div>
      {isVoided ? null : (
        <ReceiptPreview
          label={messages.receipt.of.replace('{number}', returned.document_number)}
          write={write}
        />
      )}
      <div className="flex flex-wrap gap-2">
        {isVoided ? null : <OtherWayToPrint page={receiptPage} />}
        <Button asChild variant="outline">
          <Link to="/sales/$saleId" params={{ saleId: returned.sale_id }}>
            {texts.openSale.replace('{number}', returned.sale_number)}
          </Link>
        </Button>
      </div>
      <GoodsList
        goods={returned.lines.map((line) => ({
          id: line.line_number,
          name: `${line.code} ${line.size_name}`,
          worth: line.amount,
          amount: messages.selling.times
            .replace('{amount}', formatPieces(line.quantity))
            .replace('{price}', formatRupiah(line.price)),
          facts: [
            line.items
              .map(
                ({ color_name, quantity }) => `${color_name}: ${formatNumber(quantity)}`,
              )
              .join(', '),
          ],
        }))}
      />
      <Facts
        facts={[
          {
            label: texts.refund,
            value: `${messages.sale.methods[returned.refund_method]}, ${returned.account_name}`,
          },
          { label: texts.reasonShort, value: returned.reason },
        ]}
      />
      <RecordStamps record={returned} />
      {returned.can_void ? (
        <VoidRecord
          name="void-return"
          title={texts.void}
          body={texts.voidBody}
          ownVoidUntil={returned.own_void_until}
          change={(reason) => voidReturn(client, returned.id, reason)}
        />
      ) : null}
    </>
  )
}
