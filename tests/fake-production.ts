import type { StaffRole } from '@/shared/current-staff'
import type { ProductionModel } from '@/shared/production/stage-requests'
import { type ProductionStage, stages } from '@/shared/production/stages'
import { fakeSupabase, openApp, sampleBrand } from './fake-supabase'

type Pieces = Partial<Record<ProductionStage, number>>

function model(id: string, code: string, pieces: Pieces): ProductionModel {
  const none = Object.fromEntries(stages.map((stage) => [stage, 0]))
  return {
    id,
    code,
    period_label: null,
    main_fabric_name: 'MJF 256 Wolfis',
    cut_on: '2026-12-20',
    ...(none as Record<ProductionStage, number>),
    ...pieces,
  }
}

const models = [
  model('cut', 'W-001-WLF', { uncarded: 100 }),
  model('split', 'W-002-WLF', { uncarded: 20, at_finishing: 40 }),
  model('done', 'W-003-WLF', { at_finishing: 60 }),
  model('sold', 'W-004-WLF', { in_store: 1200 }),
]

export function journeyOf(pieces: Pieces, moved: ProductionStage[]) {
  return stages.map((stage) => ({
    stage,
    pieces: pieces[stage] ?? 0,
    moved_at: moved.includes(stage) ? '2026-12-20T07:20:00Z' : null,
    moved_by: moved.includes(stage) ? 'Rina' : null,
  }))
}

export const journeyAnswers = {
  'POST /rest/v1/rpc/get_production_journey': (): [unknown] => [
    journeyOf({ uncarded: 20, at_finishing: 40 }, [
      'uncarded',
      'at_sewer',
      'to_inspect',
      'at_finishing',
    ]),
  ],
}

type Body = { search: string; only_stages: ProductionStage[] }

export const productionAnswers = {
  ...journeyAnswers,
  'POST /rest/v1/rpc/count_production_stages': (): [unknown] => [
    stages.map((stage) => ({
      stage,
      pieces: models.reduce((sum, row) => sum + row[stage], 0),
      models: models.filter((row) => row[stage] > 0).length,
    })),
  ],
  'POST /rest/v1/rpc/list_production_models': ({
    search,
    only_stages,
  }: Body): [unknown] => [
    models.filter(
      (row) =>
        row.code.toLowerCase().includes(search) &&
        (only_stages.length === 0 || only_stages.some((stage) => row[stage] > 0)),
    ),
  ],
}

export function openProduction(path: string, role: StaffRole) {
  const server = fakeSupabase({
    brands: [sampleBrand({ roles: [role] })],
    answers: productionAnswers,
  })
  server.keepSignedIn()
  const lastBody = (name: string) => server.sent(`/rest/v1/rpc/${name}`).at(-1)?.body
  return { server: { ...server, lastBody }, user: openApp(path) }
}
