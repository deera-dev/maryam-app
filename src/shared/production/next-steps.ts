import type { LinkProps } from '@tanstack/react-router'
import { holdsRole, type StaffBrand, type StaffRole } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import type { ProductionStage } from './stages'

type StepLink = Pick<LinkProps, 'to' | 'search'>
export type NextStep = {
  name: string
  roles: StaffRole[]
  link: (modelIds: string[]) => StepLink
}

const texts = messages.production.steps
const cardsForModels = '/sewing/cards/new' as LinkProps['to']
const goTo = (to: LinkProps['to'], search?: Record<string, string>) =>
  ({ to, ...(search ? { search } : {}) }) as StepLink
const withModels = (to: LinkProps['to']) => (modelIds: string[]) =>
  goTo(to, { models: modelIds.join(',') })

const scan = () => goTo('/sewing/scan')

const steps: Record<ProductionStage, NextStep[]> = {
  uncarded: [
    { name: texts.makeCards, roles: ['sewing'], link: withModels(cardsForModels) },
  ],
  at_sewer: [{ name: texts.handIn, roles: ['sewing'], link: scan }],
  to_inspect: [{ name: texts.inspect, roles: ['sewing'], link: scan }],
  in_repair: [
    { name: texts.inspectAgain, roles: ['sewing'], link: scan },
    {
      name: texts.takeBack,
      roles: ['finishing'],
      link: () => goTo('/finishing/defects', { status: 'in_repair' }),
    },
  ],
  at_finishing: [
    {
      name: texts.handOver,
      roles: ['finishing'],
      link: withModels('/finishing/batches/new'),
    },
  ],
  on_its_way: [
    {
      name: texts.receiveFinished,
      roles: ['distribution'],
      link: () => goTo('/finishing/batches', { status: 'sent' }),
    },
  ],
  in_warehouse: [
    { name: texts.send, roles: ['distribution'], link: withModels('/deliveries/new') },
  ],
  in_transit: [
    {
      name: texts.receiveSent,
      roles: ['distribution', 'cashier'],
      link: () => goTo('/deliveries', { status: 'sent' }),
    },
  ],
  in_store: [],
}

export function nameOfStep(stage: ProductionStage) {
  return steps[stage][0]?.name ?? null
}

export function ownSteps(brand: StaffBrand, stage: ProductionStage) {
  return steps[stage].filter(({ roles }) => holdsRole(brand, roles))
}
