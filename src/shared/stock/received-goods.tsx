import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { SaveBar } from '../drafts/save-bar'
import { CodeAmounts } from './code-amounts'
import { PiecesGroup } from './pieces-group'
import {
  countDifferences,
  readReceived,
  receivedGroup,
  type SentPiece,
} from './received-amounts'
import { formatPieces } from './stock-lines'
import { addPieces, readTypedPieces } from './typed-pieces'

const texts = messages.receiving

export type ReceivedModel = {
  id: string
  code: string
  colors: { name: string; sizes: (SentPiece & { name: string })[] }[]
}

type ReceivedGoodsProps = {
  models: ReceivedModel[]
  hint: string
  sentText: string
  value: string
  error: string | undefined
  onChange: (value: string) => void
}

export function piecesOf(models: ReceivedModel[]) {
  return models.flatMap(({ colors }) => colors.flatMap(({ sizes }) => sizes))
}

export function ReceivedGoods(props: ReceivedGoodsProps) {
  const { models, hint, sentText, value, error, onChange } = props
  const typed = readTypedPieces(value)[receivedGroup] ?? {}
  const received = readReceived(value)
  const describeSent = (sent: number) => sentText.replace('{amount}', formatNumber(sent))

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <p>{hint}</p>
      <div className="panel flex flex-col px-4">
        {models.map((model) => {
          const pieces = piecesOf([model])
          const differing = countDifferences(pieces, value)
          const sent = describeSent(pieces.reduce((sum, piece) => sum + piece.sent, 0))
          return (
            <CodeAmounts
              key={model.id}
              code={model.code}
              detail={
                differing > 0
                  ? `${sent} · ${texts.differing.replace('{amount}', formatNumber(differing))}`
                  : sent
              }
              total={pieces.reduce((sum, { id }) => sum + (received.get(id) || 0), 0)}
              isOpenAtFirst={models.length === 1 || differing > 0}
            >
              {model.colors.map(({ name, sizes }) => (
                <PiecesGroup
                  key={name}
                  name={name}
                  sizes={sizes.map(({ id, name: size, sent: amount }) => ({
                    id,
                    name: size,
                    hint: describeSent(amount),
                  }))}
                  typed={typed}
                  onChange={(next) => onChange(JSON.stringify({ [receivedGroup]: next }))}
                />
              ))}
            </CodeAmounts>
          )
        })}
      </div>
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

type ReceiveBarProps = { models: ReceivedModel[]; value: string; pending: boolean }

export function ReceiveBar({ models, value, pending }: ReceiveBarProps) {
  const differing = countDifferences(piecesOf(models), value)
  return (
    <SaveBar
      total={<span className="title text-2xl">{formatPieces(addPieces(value))}</span>}
      label={
        differing > 0
          ? texts.receiveDiffering.replace('{amount}', formatNumber(differing))
          : texts.allMatch
      }
      pending={pending}
    />
  )
}
