import { Fragment } from 'react'

const mark = /\*\*(.+?)\*\*/

export function withoutMarks(text: string) {
  return text.replaceAll('**', '')
}

export function MarkedText({ text }: { text: string }) {
  const parts = text
    .split(mark)
    .map((part, place) => ({ part, id: `${place} ${part}`, isBold: place % 2 === 1 }))
  return parts.map(({ part, id, isBold }) =>
    isBold ? (
      <strong key={id} className="font-bold">
        {part}
      </strong>
    ) : (
      <Fragment key={id}>{part}</Fragment>
    ),
  )
}
