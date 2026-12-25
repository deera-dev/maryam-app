import { ClipboardPaste } from 'lucide-react'
import { useState } from 'react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { Sheet } from '@/shared/ui/sheet'
import { TextAreaField } from '@/shared/ui/text-area-field'
import type { EntryColumn } from './entry-column'
import { readPastedRows } from './pasted-table'

const texts = messages.entryTable

type PasteSheetProps = { columns: EntryColumn[]; onPaste: (text: string) => void }

export function PasteSheet({ columns, onPaste }: PasteSheetProps) {
  return (
    <Sheet
      name="paste-rows"
      title={texts.paste}
      trigger={
        <Button variant="outline" size="sm" className="self-start">
          <ClipboardPaste aria-hidden className="size-5" />
          {texts.paste}
        </Button>
      }
    >
      {(close) => (
        <PasteForm
          columns={columns}
          onPaste={(text) => {
            close()
            onPaste(text)
          }}
        />
      )}
    </Sheet>
  )
}

function PasteForm({ columns, onPaste }: PasteSheetProps) {
  const [text, setText] = useState('')
  const found = text.trim() === '' ? 0 : readPastedRows(text, columns).length
  const order = columns.map(({ label }) => label).join(', ')

  return (
    <>
      <p>{texts.pasteHint}</p>
      <p>{texts.order.replace('{columns}', order)}</p>
      <TextAreaField
        label={texts.pasteField}
        className="max-h-60 whitespace-pre"
        wrap="off"
        value={text}
        onChange={({ target }) => setText(target.value)}
      />
      <Button disabled={found === 0} onClick={() => onPaste(text)}>
        {texts.insert.replace('{amount}', String(found))}
      </Button>
    </>
  )
}
