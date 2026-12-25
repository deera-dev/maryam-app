import { Link, type LinkProps, useSearch } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { type StaffRole, useCurrentStaff } from '@/shared/current-staff'
import type { FormName } from '@/shared/drafts/draft-server'
import { OtherDrafts } from '@/shared/drafts/other-drafts'
import { ScreenMessage } from '@/shared/screen-message'
import { RecordRow, rowClasses } from './record-row'
import { BackLink, RoleOnly } from './role-only'

type NewPage =
  | '/settings/locations/new'
  | '/settings/sizes/new'
  | '/settings/cash-accounts/new'
  | '/suppliers/new'

type NewRecordPageProps = {
  title: string
  formName: FormName
  page: NewPage
  listPage: LinkProps['to']
  listTitle: string
  roles?: StaffRole[]
  children: (draftId: string | undefined) => ReactNode
}

export function NewRecordPage(props: NewRecordPageProps) {
  const { title, formName, page, listPage, listTitle, roles = [] } = props
  const { brand } = useCurrentStaff()
  const { draft }: { draft?: string } = useSearch({ strict: false })

  return (
    <RoleOnly title={title} roles={roles}>
      <BackLink to={listPage}>{listTitle}</BackLink>
      <ScreenMessage title={title}>
        {props.children(draft)}
        <OtherDrafts brandId={brand.id} formName={formName}>
          {(id, text) => (
            <Link to={page} search={{ draft: id }} className={rowClasses}>
              <RecordRow name={text} />
            </Link>
          )}
        </OtherDrafts>
      </ScreenMessage>
    </RoleOnly>
  )
}
