import { Link, type LinkProps, useSearch } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { type StaffRole, useCurrentStaff } from '@/shared/current-staff'
import type { FormName } from '@/shared/drafts/draft-server'
import { OtherDrafts } from '@/shared/drafts/other-drafts'
import { ScreenMessage } from '@/shared/screen-message'
import { RecordRow, rowClasses } from './record-row'
import { BackLink, type PageLink, RoleOnly } from './role-only'

type NewRecordPageProps = {
  title: string
  formName: FormName
  page: PageLink
  listPage: PageLink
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
      <ScreenMessage title={title} back={<BackLink {...listPage}>{listTitle}</BackLink>}>
        {props.children(draft)}
        <OtherDrafts brandId={brand.id} formName={formName}>
          {(id, text) => (
            <Link
              {...page}
              search={{ draft: id } as LinkProps['search']}
              className={rowClasses}
            >
              <RecordRow name={text} />
            </Link>
          )}
        </OtherDrafts>
      </ScreenMessage>
    </RoleOnly>
  )
}
