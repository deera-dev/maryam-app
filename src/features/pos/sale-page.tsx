import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { CustomerLink } from '@/shared/customers/customer-link'
import { formatRupiah } from '@/shared/format'
import { RecordHistory } from '@/shared/history/record-history'
import { messages } from '@/shared/messages'
import { ReceiptPreview } from '@/shared/print/receipt/receipt-preview'
import { Facts } from '@/shared/records/facts'
import { RecordStamps } from '@/shared/records/record-stamps'
import { RoleOnly } from '@/shared/records/role-only'
import { VoidRecord } from '@/shared/records/void-record'
import { ScreenHeader } from '@/shared/screen-header'
import { Button } from '@/shared/ui/button'
import { Tabs } from '@/shared/ui/tabs'
import { TotalPanel } from '@/shared/ui/total-panel'
import { OpenedSale, SalesLink } from './opened-sale'
import { OtherWayToPrint, PrintReceipt } from './print-receipt'
import { writeSaleReceipt } from './receipt-text'
import { saleHistory } from './sale-history'
import { type Sale, voidSale } from './sale-requests'
import { SaleReturns } from './sale-returns'
import { saleReaders, saleStaff } from './sale-roles'
import { SaleStatus } from './sale-status'
import { SoldGoods } from './sold-goods'

const texts = messages.sale

export function SalePage() {
  return (
    <RoleOnly title={texts.title} roles={saleReaders}>
      <OpenedSale>
        {(sale) => (
          <section className="flex flex-col gap-4 pb-6">
            <ScreenHeader title={sale.document_number} isRecord back={<SalesLink />}>
              <p>
                {[sale.location_name, sale.customer_name].filter(Boolean).join(' · ')}
              </p>
              <SaleStatus status={sale.status} />
            </ScreenHeader>
            <Tabs
              tabs={[
                {
                  id: 'content',
                  label: messages.settings.content,
                  content: <SaleContent sale={sale} />,
                },
                {
                  id: 'history',
                  label: messages.history.title,
                  content: (
                    <RecordHistory
                      table="sales"
                      recordId={sale.id}
                      tables={saleHistory}
                    />
                  ),
                },
              ]}
            />
          </section>
        )}
      </OpenedSale>
    </RoleOnly>
  )
}

function SaleContent({ sale }: { sale: Sale }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const change = sale.change ?? 0
  const isVoided = sale.status === 'voided'
  const write = writeSaleReceipt(sale)
  const receiptPage = { to: '/print/sales/$saleId', params: { saleId: sale.id } } as const
  return (
    <div className="flex max-w-xl flex-col items-stretch gap-6">
      {change > 0 && sale.status === 'paid' ? (
        <TotalPanel label={texts.change} total={formatRupiah(change)} />
      ) : null}
      <div className="flex flex-wrap gap-2">
        {holdsRole(brand, saleStaff) ? (
          <Button asChild>
            <Link to="/sales/new">{texts.sellAgain}</Link>
          </Button>
        ) : null}
        {isVoided ? null : <PrintReceipt write={write} page={receiptPage} />}
      </div>
      {isVoided ? null : (
        <ReceiptPreview
          label={messages.receipt.of.replace('{number}', sale.document_number)}
          write={write}
        />
      )}
      <div className="flex flex-wrap gap-2 empty:hidden">
        {isVoided ? null : <OtherWayToPrint page={receiptPage} />}
        {sale.can_return ? (
          <Button asChild variant="outline">
            <Link to="/sales/$saleId/return" params={{ saleId: sale.id }}>
              {messages.salesReturn.record}
            </Link>
          </Button>
        ) : null}
      </div>
      <SoldGoods lines={sale.lines} />
      <Facts
        facts={[
          {
            label: texts.beforeDiscountShort,
            value: sale.discount > 0 ? formatRupiah(sale.subtotal) : null,
          },
          {
            label: texts.discount,
            value: sale.discount > 0 ? formatRupiah(sale.discount) : null,
          },
          { label: texts.total, value: formatRupiah(sale.total) },
          {
            label: texts.payment,
            value: `${texts.methods[sale.payment_method]}, ${sale.account_name}`,
          },
          {
            label: texts.received,
            value: change > 0 ? formatRupiah(sale.cash_received ?? 0) : null,
          },
          { label: texts.change, value: change > 0 ? formatRupiah(change) : null },
        ]}
      />
      <CustomerLink table="sales" documentId={sale.id} />
      <SaleReturns returns={sale.returns} />
      <RecordStamps record={sale} />
      {sale.can_void ? (
        <VoidRecord
          name="void-sale"
          title={texts.void}
          body={texts.voidBody}
          ownVoidUntil={sale.own_void_until}
          change={(reason) => voidSale(client, sale.id, reason)}
        />
      ) : null}
    </div>
  )
}
