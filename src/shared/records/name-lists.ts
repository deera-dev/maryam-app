import type { Database } from '@/lib/database.types'
import type { StaffRole } from '@/shared/current-staff'
import type { FormName } from '@/shared/drafts/draft-server'
import { messages } from '@/shared/messages'

export type NameList = Database['public']['Enums']['name_list']

type NameListTexts = {
  title: string
  add: string
  search: string
  empty: string
  name: string
  duplicate: string
  added: string
  removed: string
}

export const nameLists: Record<
  NameList,
  { formName: FormName; roles: StaffRole[]; texts: NameListTexts }
> = {
  fabric_types: { formName: 'fabric_type', roles: [], texts: messages.fabricType },
  colors: { formName: 'color', roles: ['fabric_warehouse'], texts: messages.color },
  supply_types: { formName: 'supply_type', roles: [], texts: messages.supplyType },
  addition_kinds: {
    formName: 'addition_kind',
    roles: [],
    texts: messages.additionKind,
  },
  deduction_kinds: {
    formName: 'deduction_kind',
    roles: [],
    texts: messages.deductionKind,
  },
}

export function readNameList(value: string | undefined): NameList {
  return value && value in nameLists ? (value as NameList) : 'colors'
}
