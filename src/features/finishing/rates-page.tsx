import { useState } from 'react'
import { messages } from '@/shared/messages'
import { ModelPicker } from '@/shared/product-models/model-picker'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { ScreenHeader } from '@/shared/screen-header'
import { Tabs } from '@/shared/ui/tabs'
import { RateForm } from './rate-form'
import { RateList } from './rate-list'

const texts = messages.finishingRate

export function RatesPage() {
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
            { id: 'list', label: texts.list, content: <RateList /> },
            { id: 'base', label: texts.change, content: <RateForm modelId={null} /> },
            { id: 'model', label: texts.special, content: <ModelRates /> },
          ]}
        />
      </section>
    </RoleOnly>
  )
}

function ModelRates() {
  const [modelId, setModelId] = useState('')
  return (
    <div className="flex max-w-md flex-col gap-5">
      <p>{texts.specialHint}</p>
      <ModelPicker modelId={modelId} onPick={setModelId} />
      {modelId ? <RateForm modelId={modelId} /> : null}
    </div>
  )
}
