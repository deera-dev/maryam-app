import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { AppNotification, NotificationKind } from './notification-requests'
import { nameDay } from './summary-day'

const texts = messages.notification
const counted = messages.dailySummary.counts
const kinds = Object.keys(texts.kinds) as NotificationKind[]
const countedLines = Object.keys(counted) as (keyof typeof counted)[]

type SentenceFacts = Pick<
  AppNotification,
  'kind' | 'direction' | 'person_name' | 'amount' | 'summary_day'
>

function sentencesOf(kind: NotificationKind) {
  const sentences = texts.sentences[kind]
  return typeof sentences === 'string' ? [sentences] : Object.values(sentences)
}

export function matchingKinds(search: string) {
  const words = search.trim().toLowerCase()
  if (!words) return []
  return kinds.filter((kind) =>
    [texts.kinds[kind], ...sentencesOf(kind)].some((text) =>
      text.toLowerCase().includes(words),
    ),
  )
}

export function writeSentence(notice: SentenceFacts) {
  const sentences = texts.sentences[notice.kind]
  const sentence =
    typeof sentences === 'string' ? sentences : sentences[notice.direction ?? 'addition']
  return sentence
    .replace('{name}', notice.person_name ?? '')
    .replace('{amount}', formatRupiah(notice.amount ?? 0))
    .replace('{day}', notice.summary_day ? nameDay(notice.summary_day) : '')
}

export function writeCounts(counts: Record<string, number>) {
  const facts = countedLines.flatMap((line) => {
    const amount = counts[line]
    return amount ? [counted[line].replace('{amount}', formatNumber(amount))] : []
  })
  return facts.join(', ') || texts.onlyMoney
}
