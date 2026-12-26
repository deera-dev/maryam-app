import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { loadEveryRow } from '@/shared/list/list-file'
import { ListResults } from '@/shared/list/list-results'
import { ListToolbar } from '@/shared/list/list-toolbar'
import { SearchField } from '@/shared/list/search-field'
import { useListView } from '@/shared/list/use-list-view'
import { useListedRows } from '@/shared/list/use-listed-rows'
import { RoleOnly } from '@/shared/records/role-only'
import { ScreenHeader } from '@/shared/screen-header'
import { DownloadReport } from './download-report'
import { ReportControls } from './report-controls'
import { makeReportFile } from './report-file'
import { getReport, type ReportPage } from './report-requests'
import { ReportCard, tableOf } from './report-table'
import { ReportTotals } from './report-totals'
import type { Report } from './report-types'
import { useReportChoices } from './use-report-choices'

export function ReportScreen({ report }: { report: Report }) {
  return (
    <RoleOnly title={report.title} roles={report.roles}>
      <OpenReport report={report} />
    </RoleOnly>
  )
}

function OpenReport({ report }: { report: Report }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { search, view, choices, sorts, filters, change } = useReportChoices(report)
  const listView = useListView()
  const scope = { brandId: brand.id, report: report.kind, by: view.by, of: search.of }
  const loadPage = (page: ReportPage) => getReport(client, scope, page)
  const list = useListedRows({
    choices,
    filters,
    queryKey: ['reports', scope],
    loadPage,
  })
  const totals = list.rows?.[0]?.totals
  const note = totals && report.note?.(totals, brand)

  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader title={report.title} holdsSearch />
      <div className="mb-5">
        <SearchField
          label={report.searchLabel}
          value={choices.search}
          onChange={choices.changeSearch}
        />
      </div>
      <ReportControls
        report={report}
        by={view.by}
        isNow={Boolean(view.isNow)}
        search={search}
        onChange={change}
      />
      {totals ? (
        <ReportTotals
          label={report.title}
          totals={report.totals}
          amounts={totals}
          search={search}
        />
      ) : null}
      {note ? <p className="max-w-xl">{note}</p> : null}
      <ListToolbar
        choices={choices}
        sorts={sorts}
        filters={filters}
        view={listView}
        tools={
          totals ? (
            <DownloadReport
              makeFile={async () =>
                makeReportFile({
                  report,
                  view,
                  note,
                  brandName: brand.name,
                  rows: await loadEveryRow(loadPage, {
                    search: choices.search,
                    sort: choices.sort ?? '',
                    chosen: choices.chosen,
                  }),
                  about: [
                    search.about,
                    choices.search,
                    ...(filters
                      .find(({ id }) => id === 'places')
                      ?.options.filter(({ value }) =>
                        choices.chosen.places.includes(value),
                      )
                      .map(({ label }) => label) ?? []),
                  ],
                  days: choices.chosen.dates,
                })
              }
            />
          ) : null
        }
      />
      <ListResults
        label={report.title}
        icon={report.icon}
        list={list}
        choices={choices}
        empty={report.empty}
        table={listView.isTable ? tableOf(view, search) : null}
      >
        {(row) => <ReportCard view={view} row={row} search={search} />}
      </ListResults>
    </section>
  )
}
