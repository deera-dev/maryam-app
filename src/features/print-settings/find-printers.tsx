import { useMutation } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { listPrinters } from '@/shared/print/qz'
import { Button } from '@/shared/ui/button'

const texts = messages.printing

export function usePrinterSearch() {
  const client = useClient()
  return useMutation({ mutationFn: () => listPrinters(client) })
}

type FindPrintersProps = {
  searching: ReturnType<typeof usePrinterSearch>
  children: string
}

export function FindPrinters({ searching, children }: FindPrintersProps) {
  return (
    <>
      <Button
        variant="outline"
        pending={searching.isPending}
        onClick={() => searching.mutate()}
      >
        {children}
      </Button>
      {searching.isError ? (
        <p role="alert" className="text-destructive">
          {texts.notFound}
        </p>
      ) : null}
      {searching.isSuccess ? (
        <p role="status">
          {texts.found.replace('{amount}', formatNumber(searching.data.length))}
        </p>
      ) : null}
    </>
  )
}
