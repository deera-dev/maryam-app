import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { useCurrentStaff } from '@/shared/current-staff'
import { OtherDrafts } from '@/shared/drafts/other-drafts'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'
import { BackLink, ManagerOnly } from './manager-only'
import { rowClasses, SettingsRow } from './settings-row'
import { SizeForm } from './size-form'

const texts = messages.size

export function NewSizePage() {
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const { draft }: { draft?: string } = useSearch({ strict: false })

  return (
    <ManagerOnly title={texts.add}>
      <BackLink to="/settings/sizes">{texts.title}</BackLink>
      <ScreenMessage title={texts.add}>
        <SizeForm
          sizeId={null}
          draftId={draft}
          onSaved={() => navigate({ to: '/settings/sizes', replace: true })}
        />
        <OtherDrafts brandId={brand.id} formName="size">
          {(id, text) => (
            <Link to="/settings/sizes/new" search={{ draft: id }} className={rowClasses}>
              <SettingsRow name={text} />
            </Link>
          )}
        </OtherDrafts>
      </ScreenMessage>
    </ManagerOnly>
  )
}
