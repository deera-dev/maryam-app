import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { ScreenHeader } from '@/shared/screen-header'
import { Tabs } from '@/shared/ui/tabs'
import { RateDays } from './rate-days'
import { RatesForm } from './rates-form'

const texts = messages.wageRate

export function WageRatesPage() {
  const { brand } = useCurrentStaff()
  const owner = { brandId: brand.id, workshopId: null }
  return (
    <RoleOnly title={texts.title}>
      <section className="flex flex-col gap-4 pb-6">
        <ScreenHeader
          title={texts.title}
          back={<BackLink to="/settings">{messages.settings.title}</BackLink>}
        />
        <p className="max-w-xl">{texts.body}</p>
        <Tabs
          tabs={[
            { id: 'days', label: texts.days, content: <RateDays owner={owner} /> },
            { id: 'form', label: texts.change, content: <RatesForm owner={owner} /> },
          ]}
        />
      </section>
    </RoleOnly>
  )
}
