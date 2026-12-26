import { messages } from '@/shared/messages'
import type { AppPage } from './app-pages'

const { titles, shortTitles } = messages.report

export const reportPages = {
  salesReport: {
    to: '/reports/sales',
    name: titles.sales,
    shortName: shortTitles.sales,
    icon: 'receipt',
    roles: ['finance'],
  },
  profitReport: {
    to: '/reports/profit',
    name: titles.profit,
    shortName: shortTitles.profit,
    icon: 'coins',
    roles: 'profit',
  },
  stockReport: {
    to: '/reports/stock',
    name: titles.stock,
    shortName: shortTitles.stock,
    icon: 'warehouse',
    roles: ['finance'],
  },
} satisfies Record<string, AppPage>
