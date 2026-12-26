import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Navigate, useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { getCustomer } from '@/shared/customers/customer-requests'
import { messages } from '@/shared/messages'
import { RecordPage } from '@/shared/records/record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { orderReaders } from '@/shared/stock/stock-roles'
import { CustomerForm } from './customer-form'
import { customerHistory } from './customer-history'
import { CustomerPurchases } from './customer-purchases'
import { archiveCustomer } from './customer-requests'
import { customerKeepers } from './customer-roles'
import { CustomerTotals } from './customer-totals'
import { OrderForCustomer } from './order-for-customer'
import { ResellerDetails } from './reseller-details'
import { SamePerson } from './same-person'

const texts = messages.customer

export function CustomerPage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const { customerId = '' } = useParams({ strict: false })
  const load = () => getCustomer(client, customerId)
  const { data: customer } = useQuery({
    queryKey: ['customers', 'detail', customerId],
    queryFn: load,
    enabled: holdsRole(brand, orderReaders),
  })
  const isKeeper = holdsRole(brand, customerKeepers)
  if (customer && customer.id !== customerId) {
    return (
      <Navigate
        to="/customers/$customerId"
        params={{ customerId: customer.id }}
        replace
      />
    )
  }

  return (
    <RecordPage
      key={customerId}
      table="customers"
      recordId={customerId}
      title={texts.title}
      listPage={{ to: '/customers' }}
      roles={orderReaders}
      canEdit={isKeeper}
      historyTables={customerHistory}
      duplicateText={texts.duplicate}
      load={load}
      archive={(archived) => archiveCustomer(client, customerId, archived)}
      leadingTabs={[
        {
          id: 'purchases',
          label: texts.history,
          content: customer ? (
            <div className="flex flex-col gap-4">
              {isKeeper ? <OrderForCustomer customer={customer} /> : null}
              <CustomerTotals customer={customer} />
              <CustomerPurchases customerId={customer.id} />
            </div>
          ) : null,
        },
      ]}
    >
      {customer && customer.resellers.length > 0 ? (
        <ResellerDetails resellers={customer.resellers} />
      ) : (
        <CustomerForm
          customerId={customerId}
          onSaved={() => refreshRecords(queryClient)}
        />
      )}
      {customer ? <SamePerson customer={customer} /> : null}
    </RecordPage>
  )
}
