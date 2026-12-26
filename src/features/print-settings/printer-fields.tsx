import { useState } from 'react'
import { messages } from '@/shared/messages'
import type { PrinterUse } from '@/shared/print/paper'
import { keepPrinter, printerUses, readPrinters } from '@/shared/print/printer-choice'
import { SelectField } from '@/shared/ui/select-field'
import { FindPrinters, usePrinterSearch } from './find-printers'

const texts = messages.printing

export function PrinterFields() {
  const [chosen, setChosen] = useState(readPrinters)
  const searching = usePrinterSearch()
  const found = searching.data ?? []
  const known = [...new Set([...found, ...Object.values(chosen)])].sort()

  const choose = (use: PrinterUse, printer: string) =>
    setChosen(keepPrinter(use, printer))

  return (
    <section
      className="flex max-w-xl flex-col items-start gap-5"
      aria-label={texts.direct}
    >
      <div className="flex flex-col gap-1">
        <h2 className="title text-2xl">{texts.direct}</h2>
        <p>{texts.directAbout}</p>
      </div>
      <FindPrinters searching={searching}>{texts.find}</FindPrinters>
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
