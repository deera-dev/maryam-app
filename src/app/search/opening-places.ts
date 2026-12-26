import { fabricEditors } from '@/shared/fabrics/fabric-names'
import { messages } from '@/shared/messages'
import { stockKeepers } from '@/shared/stock/stock-roles'
import type { PageId } from '../navigation/app-pages'
import type { Feature, PlaceId } from './features'

export type Place = Pick<Feature, 'to' | 'name' | 'roles'> & { id: PlaceId; page: PageId }

export const openingPlaces: Place[] = [
  {
    id: 'newOpeningStock',
    to: '/stock/openings/new',
    name: messages.openingStock.add,
    page: 'openingStock',
    roles: stockKeepers,
  },
  {
    id: 'newFabricOpening',
    to: '/fabrics/openings/new',
    name: messages.openingMaterial.addFabric,
    page: 'fabricOpenings',
    roles: fabricEditors,
  },
  {
    id: 'newSupplyOpening',
    to: '/supplies/openings/new',
    name: messages.openingMaterial.addSupply,
    page: 'supplyOpenings',
    roles: [],
  },
  {
    id: 'openingDebts',
    to: '/finance/debts/opening',
    name: messages.openingDebt.add,
    page: 'debts',
    roles: 'money',
  },
  {
    id: 'openingBalance',
    to: '/finance/opening',
    name: messages.openingBalance.add,
    page: 'cash',
    roles: 'money',
  },
]
