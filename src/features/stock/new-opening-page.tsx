import { useQuery } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { writeRows } from '@/shared/entry-table/entry-rows'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { RetryMessage } from '@/shared/retry-message'
import { stockKeepers } from '@/shared/stock/stock-roles'
import { OpeningFields, OpeningTotal } from './opening-fields'
import { recordOpenings } from './opening-requests'
import { openingRules } from './opening-rules'
import {
  buildOpeningDirectory,
  getOpeningSheet,
  type OpeningDirectory,
} from './opening-sheet'
import { expandModel } from './use-opening-rows'

const texts = messages.openingStock

const labels = {
  location_id: messages.location.title,
  rows: texts.table,
  old_codes: texts.oldCodes,
  new_colors: messages.color.title,
  note: messages.purchase.noteShort,
}

const duplicates = [
  {
    field: 'old_codes' as const,
    message: messages.pastModel.duplicate,
    constraint: 'product_models',
  },
  {
    field: 'rows' as const,
    message: messages.color.duplicate,
    constraint: 'colors_brand_id_name_key',
  },
  { field: 'rows' as const, message: texts.duplicate },
]

export function NewOpeningPage() {
  return (
    <NewRecordPage
      title={texts.add}
      formName="opening_stock"
      page={{ to: '/stock/openings/new' }}
      listPage={{ to: '/stock/openings' }}
      listTitle={texts.title}
      roles={stockKeepers}
    >
      {(draftId) => <OpenSheet draftId={draftId} />}
    </NewRecordPage>
  )
}

type OpenSheetProps = { draftId: string | undefined }

function OpenSheet({ draftId }: OpenSheetProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const sheet = useQuery({
    queryKey: ['stock', 'opening-sheet', brand.id],
    queryFn: () => getOpeningSheet(client, brand.id),
  })
  const directory = useMemo(
    () => sheet.data && buildOpeningDirectory(sheet.data),
    [sheet.data],
  )
  if (directory) return <SheetForm draftId={draftId} directory={directory} />
  return sheet.isError ? (
    <RetryMessage error={sheet.error} onRetry={() => sheet.refetch()} />
  ) : (
    <Loading />
  )
}

type SheetFormProps = OpenSheetProps & { directory: OpeningDirectory }

function SheetForm({ draftId, directory }: SheetFormProps) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const { model: modelId }: { model?: string } = useSearch({ strict: false })
  const rules = useMemo(() => openingRules(directory), [directory])

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'opening_stock', recordId: null }}
      draftId={draftId}
      rules={rules}
      labels={labels}
      duplicate={duplicates}
      isWide
      load={async () => {
        const model = directory.models.choices.find(({ id }) => id === modelId)
        return {
          location_id: '',
          rows: model ? writeRows(expandModel(model)) : '',
          old_codes: '',
          new_colors: '',
          note: '',
        }
      }}
      save={(values, draft) => recordOpenings(client, brand.id, values, draft)}
      onSaved={() => navigate({ to: '/stock/openings', replace: true })}
      total={(form) => <OpeningTotal form={form} directory={directory} />}
    >
      {(form) => <OpeningFields form={form} directory={directory} />}
    </DraftForm>
  )
}
