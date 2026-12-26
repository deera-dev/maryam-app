import { useState } from 'react'
import {
  type EntryRow,
  mostRows,
  readRows,
  writeRows,
} from '@/shared/entry-table/entry-rows'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { ChoiceChips } from '@/shared/ui/choice-chips'
import { Sheet } from '@/shared/ui/sheet'
import type { UsageDirectory } from './usage-directory'

const texts = messages.supplyUsage

type CopyUsagesProps = {
  content: string
  directory: UsageDirectory
  onCopy: (rows: string) => void
}

export function findCopied(rows: EntryRow[], { models }: UsageDirectory) {
  const complete = rows.filter(
    ({ model = '', supply, per_piece }) => models.find(model) && supply && per_piece,
  )
  const source = complete.at(-1)?.model
  return complete.filter(({ model }) => model === source)
}

export function CopyUsages({ content, directory, onCopy }: CopyUsagesProps) {
  const rows = readRows(content)
  const copied = findCopied(rows, directory)
  const source = copied[0]?.model
  if (!source) return null
  return (
    <Sheet
      name="copy-usages"
      title={texts.copy}
      trigger={
        <Button variant="outline" size="sm">
          {texts.copy}
        </Button>
      }
    >
      {(close) => (
        <CopyForm
          source={source}
          codes={directory.models.choices
            .filter(({ hasSupplies }) => !hasSupplies)
            .map(({ label }) => label)
            .filter((code) => !rows.some(({ model }) => model === code))}
          most={Math.floor((mostRows - rows.length) / copied.length)}
          onCopy={(codes) => {
            const added = codes.flatMap((model) =>
              copied.map(({ supply = '', per_piece = '' }) => ({
                model,
                supply,
                per_piece,
              })),
            )
            onCopy(writeRows([...rows, ...added]))
            close()
          }}
        />
      )}
    </Sheet>
  )
}

type CopyFormProps = {
  source: string
  codes: string[]
  most: number
  onCopy: (codes: string[]) => void
}

function CopyForm({ source, codes, most, onCopy }: CopyFormProps) {
  const [chosen, setChosen] = useState<string[]>([])
  if (codes.length === 0) return <p>{texts.copyNone}</p>
  const isTooMany = chosen.length > most

  return (
    <div className="flex flex-col gap-5">
      <p>{texts.copyBody.replace('{code}', source)}</p>
      {chosen.length < codes.length ? (
        <Button
          variant="link"
          size="inline"
          className="self-start"
          onClick={() => setChosen(codes)}
        >
          {texts.tickAll}
        </Button>
      ) : null}
      <ChoiceChips
        label={messages.cutting.code}
        options={codes.map((code) => ({ value: code, label: code }))}
        chosen={chosen}
        onChange={setChosen}
      />
      {isTooMany ? (
        <p role="alert" className="text-destructive">
          {messages.entryTable.tooMany.replace('{amount}', String(mostRows))}
        </p>
      ) : null}
      <Button
        className="sticky bottom-0"
        disabled={chosen.length === 0 || isTooMany}
        onClick={() => onCopy(chosen)}
      >
        {texts.copyNow.replace('{amount}', formatNumber(chosen.length))}
      </Button>
    </div>
  )
}
