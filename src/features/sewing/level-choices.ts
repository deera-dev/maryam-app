import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'

export const levelChoices = [
  { value: '', label: messages.issueCards.chooseLevel },
  ...toOptions(messages.wageRate.levels),
]
