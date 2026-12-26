import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { ProductionModel } from '@/shared/production/stage-requests'
import { Button } from '@/shared/ui/button'

const texts = messages.production

type PickAllProps = {
  models: ProductionModel[]
  picked: ProductionModel[]
  onChange: (models: ProductionModel[]) => void
}

export function PickAll({ models, picked, onChange }: PickAllProps) {
  if (models.length < 2) return null
  const ids = new Set(picked.map(({ id }) => id))
  const missing = models.filter(({ id }) => !ids.has(id))

  return (
    <Button
      variant="outline"
      size="sm"
      className="self-start"
      onClick={() => onChange(missing.length > 0 ? [...picked, ...missing] : [])}
    >
      {missing.length > 0
        ? texts.pickAll.replace('{amount}', formatNumber(models.length))
        : texts.unpickAll}
    </Button>
  )
}
