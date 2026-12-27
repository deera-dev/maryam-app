import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatNumber } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { PickerRows } from '@/shared/list/picker-rows'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { Sheet } from '@/shared/ui/sheet'
import {
  type CostItem,
  copyProductCosts,
  listProductCosts,
  type ProductCosts,
} from './cost-requests'
import { nameGaps, nameOfCost } from './cost-table'

const texts = messages.costForm
const noFilters = { statuses: [], complete: [], losses: [], dates: [] }

const nameItem = ({ part, name }: CostItem) =>
  (part === 'supply' || part === 'fabric') && name ? name : texts.parts[part].title

export function CopyCosts({ modelId, cost }: { modelId: string; cost: ProductCosts }) {
  const copied = cost.items.filter(
    ({ part, is_standard }) => part !== 'other' && !is_standard,
  )
  if (copied.length === 0) return null
  const names = [...new Set(copied.map(nameItem))].join(', ')
  return (
    <Sheet
      name="copy-costs"
      title={texts.copy}
      trigger={<Button variant="outline">{texts.copy}</Button>}
    >
      {(close) => (
        <>
          <p className="text-muted-foreground">
            {texts.copyBody.replace('{names}', names)}{' '}
            {copied.some(({ part }) => part === 'fabric') ? texts.copyFabric : null}
          </p>
          <CopyTargets modelId={modelId} onCopied={close} />
        </>
      )}
    </Sheet>
  )
}

function CopyTargets({ modelId, onCopied }: { modelId: string; onCopied: () => void }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const [picked, setPicked] = useState<string[]>([])
  const copy = useMutation({
    networkMode: 'always',
    mutationFn: () => copyProductCosts(client, modelId, picked),
    onSuccess: async (filled) => {
      toast(
        filled > 0
          ? texts.copied.replace('{amount}', formatNumber(filled))
          : texts.copiedNone,
      )
      onCopied()
      await refreshRecords(queryClient)
    },
  })

  return (
    <>
      <PickerRows
        title={texts.copy}
        searchLabel={messages.stock.searchCode}
        queryKey={['product_costs', brand.id, 'to-copy', modelId]}
        leaveOut={modelId}
        picked={picked}
        loadPage={(page) =>
          listProductCosts(client, brand.id, {
            ...page,
            sort: 'newest',
            chosen: noFilters,
          })
        }
        onPick={({ id }) =>
          setPicked(
            picked.includes(id)
              ? picked.filter((other) => other !== id)
              : [...picked, id],
          )
        }
      >
        {(row) => (
          <>
            <span className="break-words font-bold">{nameOfCost(row)}</span>
            <span className="break-words text-muted-foreground">
              {joinFacts([
                row.gaps.length > 0 &&
                  texts.missing.replace('{names}', nameGaps(row.gaps)),
              ]) || messages.productModelCost.completeness.yes}
            </span>
          </>
        )}
      </PickerRows>
      <FormError error={copy.error} />
      {picked.length > 0 ? (
        <Button
          className="sticky bottom-0 shrink-0"
          pending={copy.isPending}
          onClick={() => copy.mutate()}
        >
          {texts.copyNow.replace('{amount}', formatNumber(picked.length))}
        </Button>
      ) : null}
    </>
  )
}
