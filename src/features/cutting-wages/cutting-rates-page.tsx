import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { ScreenHeader } from '@/shared/screen-header'
import { Tabs } from '@/shared/ui/tabs'
import { RateDays } from './rate-days'
import { RatesForm } from './rates-form'

const texts = messages.cuttingRate

export function CuttingRatesPage() {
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
            { id: 'days', label: messages.wageRate.days, content: <RateDays /> },
            { id: 'form', label: messages.wageRate.change, content: <RatesForm /> },
          ]}
        />
      </section>
    </RoleOnly>
  )
}
