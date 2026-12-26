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
  productionReport: {
    to: '/reports/production',
    name: titles.production,
    shortName: shortTitles.production,
    icon: 'needle',
    roles: ['finance'],
  },
  wagesReport: {
    to: '/reports/wages',
    name: titles.wages,
    shortName: shortTitles.wages,
    icon: 'people',
    roles: ['finance'],
  },
  cashReport: {
    to: '/reports/cash',
    name: titles.cash,
    shortName: shortTitles.cash,
    icon: 'wallet',
    roles: 'money',
  },
  materialsReport: {
    to: '/reports/materials',
    name: titles.materials,
    shortName: shortTitles.materials,
    icon: 'foldedFabric',
    roles: 'profit',
  },
  rejectsReport: {
    to: '/reports/rejects',
    name: titles.rejects,
    shortName: shortTitles.rejects,
    icon: 'clipboard',
    roles: ['finance'],
  },
} satisfies Record<string, AppPage>
