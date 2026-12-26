import { useChoiceLoader } from '@/shared/records/use-choices'
import { useLastChoice } from '@/shared/records/use-last-choice'

export function useLikelyAccount(field: string) {
  const loadChoices = useChoiceLoader()
  const { likelyChoice, keepChoice } = useLastChoice(field)
  return {
    keepAccount: keepChoice,
    findAccount: async () => likelyChoice(await loadChoices('cash_accounts')),
  }
}
