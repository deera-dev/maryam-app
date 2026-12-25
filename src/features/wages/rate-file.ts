import { type FileRows, fileRows } from '@/shared/list/list-file'
import { messages } from '@/shared/messages'
import type { RateRow } from './rate-requests'
import { wageLevels } from './rates-form'

const texts = messages.wageRate

export function rateFileRows(rates: RateRow[]): FileRows {
  return fileRows(
    [
      [texts.from, ({ rate }) => rate.effective_from],
      [texts.level, ({ level }) => texts.levels[level]],
      [texts.amount, ({ rate, level }) => rate[level]],
      [messages.settings.statusLabel, ({ rate }) => texts.status[rate.status]],
    ],
    rates.flatMap((rate) => wageLevels.map((level) => ({ rate, level }))),
  )
}
