import { X } from 'lucide-react'
import { describeDates } from '@/shared/list/date-range'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { SelectField } from '@/shared/ui/select-field'
import { daysOf } from './report-period'
import type { ReportChange, ReportSearch } from './report-search'
import type { Report } from './report-types'

const texts = messages.report

type ReportControlsProps = {
  report: Report
  by: string
  search: ReportSearch & { period: string }
  onChange: (change: ReportChange) => void
}

export function ReportControls({ report, by, search, onChange }: ReportControlsProps) {
  const { period, about, of } = search
  const isNamed = period in texts.periods

  return (
    <div className="flex flex-col gap-4">
      <div className="grid max-w-xl grid-cols-2 gap-3">
        <SelectField
          label={texts.countedBy}
          value={by}
          choices={report.views.map((view) => ({ value: view.by, label: view.label }))}
          onChange={({ target }) => onChange({ by: target.value, sort: undefined })}
        />
        <SelectField
          label={texts.period}
          value={period}
          choices={[
            ...toOptions(texts.periods),
            ...(isNamed
              ? []
              : [{ value: period, label: describeDates(daysOf(period) ?? []) ?? '' }]),
          ]}
          onChange={({ target }) => onChange({ period: target.value })}
        />
      </div>
      {of ? (
        <Button
          variant="outline"
          size="sm"
          className="max-w-full self-start bg-wash font-semibold"
          aria-label={messages.list.removeFilter.replace('{name}', about ?? '')}
          onClick={() => onChange({ of: undefined, about: undefined })}
        >
          <span className="min-w-0 truncate">
            {texts.only.replace('{name}', about ?? texts.unnamed)}
          </span>
          <X aria-hidden className="size-5 shrink-0" />
        </Button>
      ) : null}
    </div>
  )
}
