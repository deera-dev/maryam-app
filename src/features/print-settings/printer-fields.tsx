import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { PrinterUse } from '@/shared/print/paper'
import { keepPrinters, printerUses, readPrinters } from '@/shared/print/printer-choice'
import { listPrinters } from '@/shared/print/qz'
import { Button } from '@/shared/ui/button'
import { SelectField } from '@/shared/ui/select-field'

const texts = messages.printing

export function PrinterFields() {
  const client = useClient()
  const [chosen, setChosen] = useState(readPrinters)
  const searching = useMutation({ mutationFn: () => listPrinters(client) })
  const found = searching.data ?? []
  const known = [...new Set([...found, ...Object.values(chosen)])].sort()

  const choose = (use: PrinterUse, printer: string) => {
    const { [use]: _, ...others } = chosen
    const next = printer ? { ...others, [use]: printer } : others
    keepPrinters(next)
    setChosen(next)
  }

  return (
    <section
      className="flex max-w-xl flex-col items-start gap-5"
      aria-label={texts.direct}
    >
      <div className="flex flex-col gap-1">
        <h2 className="title text-2xl">{texts.direct}</h2>
        <p>{texts.directAbout}</p>
      </div>
      <Button
        variant="outline"
        pending={searching.isPending}
        onClick={() => searching.mutate()}
      >
        {texts.find}
      </Button>
      {searching.isError ? (
        <p role="alert" className="text-destructive">
          {texts.notFound}
        </p>
      ) : null}
      {searching.isSuccess ? (
        <p role="status">{texts.found.replace('{amount}', formatNumber(found.length))}</p>
      ) : null}
      {known.length > 0 ? (
        <div className="flex w-full flex-col gap-4">
          {printerUses.map((use) => (
            <SelectField
              key={use}
              label={texts.uses[use]}
              value={chosen[use] ?? ''}
              choices={[
                { value: '', label: texts.throughDialog },
                ...known.map((printer) => ({ value: printer, label: printer })),
              ]}
              onChange={(event) => choose(use, event.target.value)}
            />
          ))}
          <p className="text-muted-foreground">{texts.keptHere}</p>
        </div>
      ) : null}
    </section>
  )
}
