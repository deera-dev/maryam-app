import { useState } from 'react'
import { messages } from '@/shared/messages'
import {
  keepReceiptLanguage,
  type ReceiptLanguage,
  readReceiptLanguage,
  receiptLanguages,
} from '@/shared/print/receipt/receipt-printer'
import { SwitchField } from '@/shared/ui/switch-field'

const texts = messages.receipt

export function ReceiptLanguageField() {
  const [language, setLanguage] = useState(readReceiptLanguage)
  return (
    <div className="flex w-full flex-col gap-3">
      <div className="w-full max-w-xs">
        <SwitchField
          label={texts.language}
          name="receipt-language"
          choices={receiptLanguages.map((value) => ({
            value,
            label: texts.languages[value],
          }))}
          chosen={language}
          onChange={({ target }) => {
            const next = target.value as ReceiptLanguage
            keepReceiptLanguage(next)
            setLanguage(next)
          }}
        />
      </div>
      <p className="text-muted-foreground">{texts.languageHint}</p>
    </div>
  )
}
