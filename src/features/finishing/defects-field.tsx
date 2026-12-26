import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { listReasons } from '@/shared/reject-reasons/reason-queries'
import { RetryMessage } from '@/shared/retry-message'
import { Button } from '@/shared/ui/button'
import { DefectFields } from './defect-fields'
import { listCards } from './defect-requests'
import type { FinishingModel } from './model-requests'
import { newDefect, readDefects, type TypedDefect } from './typed-defects'

const texts = messages.finishingDefect

type DefectsFieldProps = {
  model: FinishingModel
  value: string
  error: string | undefined
  onChange: (value: string) => void
}

export function useReasons() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery({
    queryKey: ['reject_reasons', 'choices', brand.id],
    queryFn: () => listReasons(client, brand.id),
  })
}

export function DefectsField({ model, value, error, onChange }: DefectsFieldProps) {
  const client = useClient()
  const reasons = useReasons()
  const cards = useQuery({
    queryKey: ['finishing', 'cards', model.id],
    queryFn: () => listCards(client, model.id),
  })
  const defects = readDefects(value)
  const write = (next: TypedDefect[]) => onChange(JSON.stringify(next))
  const items = model.items.filter(({ remaining }) => remaining > 0)
  const failed = [reasons, cards].find(({ isError, data }) => isError && !data)

  if (failed) {
    return <RetryMessage error={failed.error} onRetry={() => failed.refetch()} />
  }
  if (!reasons.data || !cards.data) return <Loading />
  if (items.length === 0) return <p>{texts.noneLeft}</p>
  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      {defects.map((defect, index) => (
        <DefectFields
          key={defect.id}
          defect={defect}
          place={index + 1}
          items={items}
          cards={cards.data}
          reasons={reasons.data}
          onChange={(next) =>
            write(defects.map((other) => (other === defect ? next : other)))
          }
          onRemove={
            defects.length > 1
              ? () => write(defects.filter((other) => other !== defect))
              : undefined
          }
        />
      ))}
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
      <Button
        variant="outline"
        className="self-start"
        onClick={() => write([...defects, newDefect()])}
      >
        {texts.another}
      </Button>
    </div>
  )
}
