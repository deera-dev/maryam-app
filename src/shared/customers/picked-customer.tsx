import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'

const texts = messages.customer

type PickedCustomerProps = { name: string; onChange: () => void }

export function PickedCustomer({ name, onChange }: PickedCustomerProps) {
  return (
    <div className="panel flex items-center justify-between gap-3 px-5 py-3">
      <p className="flex min-w-0 flex-col">
        <span className="text-muted-foreground">{texts.one}</span>
        <span className="break-words font-bold text-lg">{name}</span>
      </p>
      <Button variant="outline" size="sm" onClick={onChange}>
        {texts.change}
      </Button>
    </div>
  )
}
