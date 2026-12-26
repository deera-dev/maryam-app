import { Link, useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Facts } from '@/shared/records/facts'
import { OpenedDocument } from '@/shared/records/opened-document'
import { RecordStamps } from '@/shared/records/record-stamps'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { VoidRecord } from '@/shared/records/void-record'
import { GoodsList } from '@/shared/sale-goods/goods-list'
import { formatPieces } from '@/shared/stock/stock-lines'
import { orderReaders } from '@/shared/stock/stock-roles'
import { Button } from '@/shared/ui/button'
import { StatusBadge } from '@/shared/ui/status-badge'
import { TotalPanel } from '@/shared/ui/total-panel'
import { orderReturnHistory } from './order-return-history'
import {
  getOrderReturn,
  type OrderReturn,
  voidOrderReturn,
} from './order-return-requests'

const texts = messages.orderReturn

export function OrderReturnPage() {
  const client = useClient()
  const { returnId = '' } = useParams({ strict: false })
  return (
    <RoleOnly title={texts.title} roles={orderReaders}>
      <OpenedDocument
        table="order_returns"
        group="sales_orders"
        tables={orderReturnHistory}
        recordId={returnId}
        load={() => getOrderReturn(client, returnId)}
        back={<BackLink to="/orders/returns">{texts.title}</BackLink>}
        about={({ customer_name, voided_at }) => (
          <>
            <p>{customer_name}</p>
            {voided_at ? <StatusBadge status="voided" /> : null}
          </>
        )}
      >
        {(returned) => <ReturnContent returned={returned} />}
      </OpenedDocument>
    </RoleOnly>
  )
}

function ReturnContent({ returned }: { returned: OrderReturn }) {
  const client = useClient()
  const { refunded, refund_account_name } = returned
  return (
    <>
      <TotalPanel label={texts.billDown} total={formatRupiah(returned.total)} />
      <Button asChild variant="outline" className="self-start">
        <Link to="/orders/$orderId" params={{ orderId: returned.sales_order_id }}>
          {messages.salesReturn.openSale.replace('{number}', returned.order_number)}
        </Link>
      </Button>
      <GoodsList
        goods={returned.lines.map((line) => ({
          id: line.id,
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
          { label: texts.reason, value: returned.reason },
          { label: texts.location, value: returned.location_name },
          {
            label: texts.moneyBack,
            value:
              refund_account_name &&
              texts.moneyBackFrom
                .replace('{amount}', formatRupiah(refunded))
                .replace('{account}', refund_account_name),
          },
        ]}
      />
      <RecordStamps record={returned} />
      {returned.can_void ? (
        <VoidRecord
          name="void-order-return"
          title={texts.void}
          body={texts.voidBody}
          ownVoidUntil={returned.own_void_until}
          change={(reason) => voidOrderReturn(client, returned.id, reason)}
        />
      ) : null}
    </>
  )
}
