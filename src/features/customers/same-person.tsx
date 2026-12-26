import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import type { Customer } from '@/shared/customers/customer-requests'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { cardClasses, cardListClasses, rowClasses } from '@/shared/records/record-row'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { separateCustomer } from './customer-requests'
import { MergeCustomer } from './merge-customer'

const texts = messages.customer

export function SamePerson({ customer }: { customer: Customer }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const separate = useMutation({
    mutationFn: (entryId: string) => separateCustomer(client, entryId),
    onSuccess: () => toast(texts.separated),
    onSettled: () => refreshRecords(queryClient),
  })
  const entries = customer.merged_entries

  return (
    <section aria-label={texts.samePerson} className="flex flex-col items-start gap-3">
      <h2 className="title text-2xl">{texts.samePerson}</h2>
      <p>{texts.samePersonHint}</p>
      {entries.length > 0 ? (
        <ul aria-label={texts.mergedEntries} className={`${cardListClasses} w-full`}>
          {entries.map((entry) => (
            <li key={entry.id} className={cardClasses}>
              <div className={rowClasses}>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="break-words font-bold text-lg">{entry.name}</span>
                  <span className="break-words text-muted-foreground">
                    {joinFacts([
                      entry.phone,
                      entry.address,
                      texts.times.replace('{amount}', String(entry.purchases)),
                    ])}
                  </span>
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  pending={separate.isPending && separate.variables === entry.id}
                  onClick={() => separate.mutate(entry.id)}
                >
                  {texts.separate}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      <FormError error={separate.error} />
      <MergeCustomer customer={customer} />
    </section>
  )
}
