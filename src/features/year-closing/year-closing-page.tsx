import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatNumber } from '@/shared/format'
import { EmptyList } from '@/shared/list/empty-list'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { Facts } from '@/shared/records/facts'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { PeriodChange } from './period-change'
import {
  closePeriod,
  type FiscalPeriod,
  listPeriods,
  reopenPeriod,
} from './period-requests'

const texts = messages.yearClosing

export function YearClosingPage() {
  return (
    <RoleOnly title={texts.title} roles="owner">
      <Periods />
    </RoleOnly>
  )
}

function Periods() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const periods = useQuery({
    queryKey: ['fiscal_periods', brand.id],
    queryFn: () => listPeriods(client, brand.id),
  })
  if (periods.data === undefined) {
    return periods.isError ? (
      <RetryPage error={periods.error} onRetry={() => periods.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  const current = periods.data.find(({ ends_on }) => ends_on === null)
  const closed = periods.data.filter(({ ends_on }) => ends_on !== null)

  return (
    <section className="flex max-w-xl flex-col gap-6 pb-6">
      <ScreenHeader
        title={texts.title}
        back={<BackLink to="/settings">{messages.settings.title}</BackLink>}
      />
      <p>{texts.body}</p>
      {current ? (
        <CurrentPeriod period={current} last={closed[0]} />
      ) : (
        <EmptyList icon="scissors">{texts.empty}</EmptyList>
      )}
      {closed.length > 0 ? (
        <div className="flex flex-col gap-3">
          <h2 className="title text-xl">{texts.closed}</h2>
          <Facts
            facts={closed.map((period) => ({
              label: nameOf(period),
              value: `${formatDay(period.starts_on)} – ${formatDay(period.ends_on ?? '')} · ${countCodes(period)}`,
            }))}
          />
        </div>
      ) : null}
    </section>
  )
}

type CurrentPeriodProps = { period: FiscalPeriod; last: FiscalPeriod | undefined }

function CurrentPeriod({ period, last }: CurrentPeriodProps) {
  const client = useClient()
  const fill = (text: string) =>
    text
      .replaceAll('{name}', period.name)
      .replaceAll('{next}', period.next_name ?? '')
      .replaceAll('{last}', last?.name ?? '')

  return (
    <>
      <Facts
        facts={[
          { label: texts.current, value: nameOf(period) },
          { label: messages.list.from, value: formatDay(period.starts_on) },
          { label: texts.codes, value: countCodes(period) },
          {
            label: texts.uncut,
            value: period.uncut_orders ? formatNumber(period.uncut_orders) : null,
          },
        ]}
      />
      {period.codes > 0 ? (
        <PeriodChange
          name="close-period"
          title={fill(texts.close)}
          done={fill(texts.done)}
          change={() => closePeriod(client, period.id)}
        >
          <ul className="flex list-disc flex-col gap-2 pl-5">
            {texts.effects.map((effect) => (
              <li key={effect}>{fill(effect)}</li>
            ))}
          </ul>
        </PeriodChange>
      ) : null}
      {period.can_reopen ? (
        <PeriodChange
          name="reopen-period"
          title={fill(texts.reopen)}
          done={fill(texts.reopened)}
          variant="outline"
          change={() => reopenPeriod(client, period.id)}
        >
          <p>{fill(texts.reopenBody)}</p>
        </PeriodChange>
      ) : null}
    </>
  )
}

const nameOf = ({ name }: FiscalPeriod) => `${messages.productModel.period} ${name}`
const countCodes = ({ codes }: FiscalPeriod) =>
  texts.counted.replace('{count}', formatNumber(codes))
