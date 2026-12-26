import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type CashAccountState = {
  accountId: string | null
  chooseAccount: (accountId: string) => void
}

export const useCashAccountStore = create<CashAccountState>()(
  persist(
    (set) => ({
      accountId: null,
      chooseAccount: (accountId) => set({ accountId }),
    }),
    { name: 'doubleco-trial.cash-account' },
  ),
)
