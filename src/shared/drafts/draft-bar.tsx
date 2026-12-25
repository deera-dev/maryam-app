import type { ReactNode } from 'react'
import { formatMoment } from '@/shared/format-moment'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import type { OpenedDraft } from './draft-server'

type BarProps = { children: ReactNode; action: string; onAction: () => void }

function Bar({ children, action, onAction }: BarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-control bg-field py-2 pr-2 pl-4">
      <p className="min-w-0 flex-1 basis-40 font-semibold">{children}</p>
      <Button variant="outline" size="sm" onClick={onAction}>
        {action}
      </Button>
    </div>
  )
}

export function ContinuedBar(props: { draft: OpenedDraft; onDiscard: () => void }) {
  const { updatedAt, lastEditedBy } = props.draft
  return (
    <Bar action={messages.draft.startOver} onAction={props.onDiscard}>
      {messages.draft.from(formatMoment(updatedAt), lastEditedBy)}
    </Bar>
  )
}

export function WatchedBar(props: { draft: OpenedDraft; onTakeOver: () => void }) {
  const { editingBy, isOwnSession } = props.draft
  if (!editingBy) {
    return (
      <Bar action={messages.draft.goOn} onAction={props.onTakeOver}>
        {messages.draft.free}
      </Bar>
    )
  }
  return (
    <Bar action={messages.draft.takeOver} onAction={props.onTakeOver}>
      {isOwnSession
        ? messages.draft.otherDevice
        : messages.draft.beingFilledIn(editingBy)}
    </Bar>
  )
}

export function ConflictNote(props: { fields: { label: string; latest: string }[] }) {
  if (props.fields.length === 0) return null
  return (
    <div role="alert" className="rounded-control border border-field-border px-4 py-3">
      <p className="font-semibold">{messages.draft.changedElsewhere}</p>
      <ul className="mt-1">
        {props.fields.map(({ label, latest }) => (
          <li key={label} className="break-words">
            {label}: <span className="font-bold">{latest || messages.draft.empty}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
