import type { ReactNode } from 'react'
import { seesSalaries, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'

type SalaryOnlyProps = { title: string; children: ReactNode }

export function SalaryOnly({ title, children }: SalaryOnlyProps) {
  const { brand } = useCurrentStaff()
  if (seesSalaries(brand)) return children
  return <ScreenMessage title={title} body={messages.salary.closed} />
}
