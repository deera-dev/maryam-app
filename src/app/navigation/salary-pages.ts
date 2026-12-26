import { messages } from '@/shared/messages'
import type { AppPage } from './app-pages'

export const salaryPages = {
  salaries: {
    to: '/salaries',
    name: messages.salary.title,
    icon: 'coins',
    roles: 'salary',
  },
  staffAdvances: {
    to: '/staff-advances',
    name: messages.staffAdvance.title,
    shortName: messages.cashAdvance.title,
    icon: 'wallet',
    roles: 'salary',
  },
  salaryAdjustments: {
    to: '/salary-adjustments',
    name: messages.salaryAdjustment.title,
    shortName: messages.payAdjustment.title,
    icon: 'receipt',
    roles: 'salary',
  },
} satisfies Record<string, AppPage>
