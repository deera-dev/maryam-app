import { listAmounts } from '@/shared/list/goods-columns'
import { type FileRows, fileRows } from '@/shared/list/list-file'
import { messages } from '@/shared/messages'
import type { CardRow } from './card-requests'
import { describeCard } from './card-status'

const texts = messages.sewingCard

export function cardFileRows(cards: CardRow[]): FileRows {
  return fileRows(
    [
      [messages.scan.number, ({ number }) => number],
      [
        messages.settings.statusLabel,
        (card) => describeCard(card.status, card.is_inspected),
      ],
      [texts.takenOn, ({ taken_on }) => taken_on],
      [texts.makerCode, ({ maker_code }) => maker_code],
      [texts.maker, ({ maker_name }) => maker_name],
      [messages.cutting.code, ({ model_code }) => model_code],
      [messages.color.title, ({ colors }) => listAmounts(colors)],
      [messages.size.title, ({ size_name }) => size_name],
      [texts.pieces, ({ quantity }) => quantity],
      [texts.handedInOn, ({ handed_in_on }) => handed_in_on],
    ],
    cards,
  )
}
