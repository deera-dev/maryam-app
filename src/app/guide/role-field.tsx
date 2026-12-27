import { useNavigate, useSearch } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { SelectField } from '@/shared/ui/select-field'
import { type GuideSearch, guideRoles } from './guide-search'
import { nameOfRole, useGuideReader } from './use-guide-reader'

const choices = guideRoles.map((role) => ({ value: role, label: nameOfRole(role) }))

export function RoleField({ to }: { to: '/guide' | '/print/guide' }) {
  const navigate = useNavigate()
  const search: GuideSearch = useSearch({ strict: false })
  const { choosesRole, role, ownRole } = useGuideReader()
  if (!choosesRole) return null
  return (
    <SelectField
      label={messages.guide.for}
      choices={choices}
      value={role ?? ownRole ?? ''}
      onChange={({ target }) =>
        navigate({
          to,
          search: { ...search, role: target.value as (typeof guideRoles)[number] },
          replace: true,
          resetScroll: false,
        })
      }
    />
  )
}
