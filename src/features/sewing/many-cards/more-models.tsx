import { useQueryClient } from '@tanstack/react-query'
import { ListPlus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatNumber } from '@/shared/format'
import { PickerField } from '@/shared/list/picker-field'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { listModelsToSew } from '../model-requests'
import { type ModelToCard, modelsToCardQuery } from './many-cards-requests'
import { mostListed, type TypedModel, waitingModels } from './typed-models'

const texts = messages.manyCards

type MoreModelsProps = {
  models: ModelToCard[]
  listed: TypedModel[]
  onAdd: (ids: string[]) => void
  onRemove: (id: string) => void
}

export function MoreModels({ models, listed, onAdd, onRemove }: MoreModelsProps) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const waiting = waitingModels(models, listed).slice(0, mostListed)
  const picked = listed.map(({ id }) => id)

  function pick(id: string) {
    if (picked.includes(id)) return onRemove(id)
    onAdd([id])
    if (models.some((model) => model.id === id)) return
    queryClient.invalidateQueries({
      queryKey: modelsToCardQuery(client, brand.id).queryKey,
    })
  }

  return (
    <div className="flex min-w-0 flex-col items-stretch gap-3">
      {waiting.length > 0 ? (
        <Button variant="outline" className="self-start" onClick={() => onAdd(waiting)}>
          <ListPlus aria-hidden className="size-5" />
          {texts.addWaiting.replace('{amount}', formatNumber(waiting.length))}
        </Button>
      ) : null}
      <PickerField
        name="pick-model-to-card"
        label={texts.addModel}
        title={messages.productModel.pick}
        searchLabel={messages.productModel.search}
        chosen={null}
        queryKey={['sewing_cards', 'uncarded', brand.id]}
        loadPage={(page) =>
          listModelsToSew(client, brand.id, {
            ...page,
            sort: 'newest',
            chosen: { cards: ['uncarded'] },
          })
        }
        picked={picked}
        onPick={({ id }) => pick(id)}
      >
        {({ code, uncarded }) => (
          <>
            <span className="break-words font-bold">{code}</span>
            <span className="text-muted-foreground">
              {messages.sewing.uncarded.replace('{amount}', formatNumber(uncarded))}
            </span>
          </>
        )}
      </PickerField>
    </div>
  )
}
