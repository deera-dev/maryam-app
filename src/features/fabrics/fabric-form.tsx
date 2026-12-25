import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { nameOf, useChoices } from '@/shared/records/use-choices'
import { FabricFields } from './fabric-fields'
import { saveFabric } from './fabric-requests'
import { fabricRules, readColorways } from './fabric-rules'
import { loadFabric } from './load-fabric'

const texts = messages.fabric

const labels = {
  name: texts.name,
  supplier_id: texts.supplier,
  vendor_code: texts.vendorCode,
  fabric_type_id: texts.type,
  short_code: texts.shortCode,
  unit: texts.unit,
  colorways: texts.colors,
}

const duplicates = [
  {
    field: 'short_code' as const,
    message: texts.duplicateShortCode,
    constraint: 'fabrics_short_code_key',
  },
  {
    field: 'vendor_code' as const,
    message: texts.duplicateVendorCode,
    constraint: 'fabrics_vendor_code_key',
  },
  { field: 'colorways' as const, message: texts.duplicateColor },
]

type FabricFormProps = {
  fabricId: string | null
  draftId?: string | undefined
  onSaved: () => unknown
}

export function FabricForm({ fabricId, draftId, onSaved }: FabricFormProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const suppliers = useChoices('suppliers')
  const types = useChoices('fabric_types')
  const colors = useChoices('colors')

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'fabric', recordId: fabricId }}
      draftId={draftId}
      rules={fabricRules}
      labels={labels}
      describe={{
        supplier_id: (id) => nameOf(suppliers.data, id),
        fabric_type_id: (id) => nameOf(types.data, id),
        unit: (unit) => texts.units[unit as keyof typeof texts.units],
        colorways: (content) =>
          readColorways(content)
            .filter(({ archived }) => !archived)
            .map(({ code, color_id }) =>
              `${code} ${nameOf(colors.data, color_id)}`.trim(),
            )
            .join(', '),
      }}
      duplicate={duplicates}
      load={() => loadFabric(client, fabricId)}
      save={(values, draft) =>
        saveFabric(
          client,
          { brand_id: brand.id, fabric_id: fabricId ?? crypto.randomUUID() },
          values,
          draft,
        )
      }
      onSaved={onSaved}
    >
      {(form) => <FabricFields form={form} />}
    </DraftForm>
  )
}
