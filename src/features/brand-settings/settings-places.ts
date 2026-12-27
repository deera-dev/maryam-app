import { messages } from '@/shared/messages'
import type { PageLink } from '@/shared/records/role-only'

const { about } = messages.settings

type SettingsPlace = PageLink & {
  id: keyof typeof about
  name: string
  about: string
}

export const settingsPlaces: SettingsPlace[] = [
  {
    id: 'brand',
    to: '/settings/brand',
    name: messages.brandSettings.title,
    about: about.brand,
  },
  {
    id: 'locations',
    to: '/settings/locations',
    name: messages.settings.locations,
    about: about.locations,
  },
  {
    id: 'sizes',
    to: '/settings/sizes',
    name: messages.settings.sizes,
    about: about.sizes,
  },
  {
    id: 'cashAccounts',
    to: '/settings/cash-accounts',
    name: messages.cashAccount.title,
    about: about.cashAccounts,
  },
  {
    id: 'cutters',
    to: '/settings/cutters',
    name: messages.cutter.title,
    about: about.cutters,
  },
  {
    id: 'wageRates',
    to: '/settings/wage-rates',
    name: messages.wageRate.title,
    about: about.wageRates,
  },
  {
    id: 'workshops',
    to: '/settings/workshops',
    name: messages.workshop.title,
    about: about.workshops,
  },
  {
    id: 'rejectReasons',
    to: '/settings/reject-reasons',
    name: messages.rejectReason.title,
    about: about.rejectReasons,
  },
  {
    id: 'finishingTasks',
    to: '/settings/finishing-tasks',
    name: messages.finishingTask.title,
    about: about.finishingTasks,
  },
  {
    id: 'cuttingRates',
    to: '/settings/cutting-rates',
    name: messages.cuttingRate.title,
    about: about.cuttingRates,
  },
  {
    id: 'finishingRates',
    to: '/settings/finishing-rates',
    name: messages.finishingRate.title,
    about: about.finishingRates,
  },
  {
    id: 'fixedCosts',
    to: '/settings/fixed-costs',
    name: messages.fixedCost.title,
    about: about.fixedCosts,
  },
  {
    id: 'standardCosts',
    to: '/settings/standard-costs',
    name: messages.standardCost.title,
    about: about.standardCosts,
  },
  {
    id: 'fabricTypes',
    to: '/settings/names/$list',
    params: { list: 'fabric_types' },
    name: messages.fabricType.title,
    about: about.fabricTypes,
  },
  {
    id: 'colors',
    to: '/settings/names/$list',
    params: { list: 'colors' },
    name: messages.color.title,
    about: about.colors,
  },
  {
    id: 'supplyTypes',
    to: '/settings/names/$list',
    params: { list: 'supply_types' },
    name: messages.supplyType.title,
    about: about.supplyTypes,
  },
  {
    id: 'additionKinds',
    to: '/settings/names/$list',
    params: { list: 'addition_kinds' },
    name: messages.additionKind.title,
    about: about.additionKinds,
  },
  {
    id: 'deductionKinds',
    to: '/settings/names/$list',
    params: { list: 'deduction_kinds' },
    name: messages.deductionKind.title,
    about: about.deductionKinds,
  },
  {
    id: 'yearClosing',
    to: '/settings/year-closing',
    name: messages.yearClosing.title,
    about: about.yearClosing,
  },
  {
    id: 'dailySummary',
    to: '/settings/daily-summary',
    name: messages.dailySummary.title,
    about: about.dailySummary,
  },
  {
    id: 'printing',
    to: '/settings/printing',
    name: messages.printing.title,
    about: about.printing,
  },
]

export const ownerPlaces = new Set<SettingsPlace['id']>(['fixedCosts', 'yearClosing'])

export const doublecoPlace: SettingsPlace = {
  id: 'doubleco',
  to: '/settings/doubleco',
  name: messages.doubleco.title,
  about: about.doubleco,
}
