import { Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'

const texts = messages.printing

export function PrinterNote({ printer }: { printer: string | undefined }) {
  return (
    <div className="flex max-w-xl flex-col items-start">
      {printer ? <p>{texts.goesTo.replace('{printer}', printer)}</p> : null}
      <Button asChild variant="link" size="inline">
        <Link to="/settings/printing">{texts.open}</Link>
      </Button>
    </div>
  )
}
