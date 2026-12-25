import type { AppClient } from '@/lib/supabase'
import { getFabric } from '@/shared/fabrics/fabric-queries'
import { type FabricInput, newColorway } from './fabric-rules'

export async function loadFabric(
  client: AppClient,
  fabricId: string | null,
): Promise<FabricInput> {
  const fabric = fabricId ? await getFabric(client, fabricId) : null
  const colorways = fabric?.fabric_colorways.map(
    ({ id, code, color_id, archived_at }) => ({
      id,
      code: code ?? '',
      color_id,
      archived: archived_at !== null,
      saved: true,
    }),
  )
  return {
    name: fabric?.name ?? '',
    supplier_id: fabric?.supplier_id ?? '',
    vendor_code: fabric?.vendor_code ?? '',
    fabric_type_id: fabric?.fabric_type_id ?? '',
    short_code: fabric?.short_code ?? '',
    unit: fabric?.unit ?? 'yard',
    colorways: JSON.stringify(colorways ?? [newColorway()]),
  }
}
