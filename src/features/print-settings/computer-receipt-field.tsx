import { messages } from '@/shared/messages'
import { SelectField } from '@/shared/ui/select-field'
import { FindPrinters, usePrinterSearch } from './find-printers'

const texts = messages.receipt

type ComputerReceiptFieldProps = {
  printer: string
  onChange: (printer: string) => void
}

export function ComputerReceiptField({ printer, onChange }: ComputerReceiptFieldProps) {
  const searching = usePrinterSearch()
  const known = [...new Set([...(searching.data ?? []), printer])].filter(Boolean).sort()
  return (
    <section
      className="flex w-full flex-col items-start gap-3"
      aria-label={texts.computer}
    >
      <h3 className="font-semibold">{texts.computer}</h3>
      <p>{texts.computerAbout}</p>
      <FindPrinters searching={searching}>{texts.findOnComputer}</FindPrinters>
      {known.length > 0 ? (
        <SelectField
          label={texts.printer}
          value={printer}
          choices={[
            { value: '', label: texts.notOnComputer },
            ...known.map((name) => ({ value: name, label: name })),
          ]}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : null}
    </section>
  )
}
