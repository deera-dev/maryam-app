import { LayoutList, Table2 } from 'lucide-react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'

type TableSwitchProps = { isTable: boolean; onChange: (isTable: boolean) => void }

export function TableSwitch({ isTable, onChange }: TableSwitchProps) {
  const NextView = isTable ? LayoutList : Table2
  return (
    <Button variant="outline" size="sm" onClick={() => onChange(!isTable)}>
      <NextView aria-hidden className="size-5" />
      {isTable ? messages.list.cards : messages.list.table}
    </Button>
  )
}
