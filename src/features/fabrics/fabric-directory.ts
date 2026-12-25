import type { AppClient } from '@/lib/supabase'
import { type Choice, createDirectory } from '@/shared/entry-table/directory'
import { fabricName } from '@/shared/fabrics/fabric-names'
import type { FabricUnit } from '@/shared/fabrics/fabric-queries'

export async function listFabricsWithColors(client: AppClient, brandId: string) {
  const { data, error } = await client
    .from('fabrics')
    .select(
      'id, name, vendor_code, short_code, unit, supplier_id, archived_at, fabric_colorways(id, code, archived_at, colors(name))',
    )
    .eq('brand_id', brandId)
    .order('name')
  if (error) throw error
  return data
}

type ListedFabric = Awaited<ReturnType<typeof listFabricsWithColors>>[number]

export type FabricChoice = Choice & {
  unit: FabricUnit
  supplierId: string
  colors: ReturnType<typeof listColors>
}

function listColors({ fabric_colorways }: ListedFabric) {
  return createDirectory(
    fabric_colorways
      .filter(({ archived_at }) => archived_at === null)
      .sort((a, b) =>
        (a.code ?? '').localeCompare(b.code ?? '', undefined, { numeric: true }),
      )
      .map(({ id, code, colors: { name } }) => ({
        id,
        label: [code, name].filter(Boolean).join(' · '),
        names: [name, code ?? ''],
      })),
  )
}

export function buildFabricDirectory(fabrics: ListedFabric[]) {
  const inUse = fabrics.filter(({ archived_at }) => archived_at === null)
  const nameCounts = new Map<string, number>()
  for (const fabric of inUse) {
    const name = fabricName(fabric)
    nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1)
  }
  const choices = inUse.map((fabric): FabricChoice => {
    const name = fabricName(fabric)
    const isShared = (nameCounts.get(name) ?? 0) > 1
    return {
      id: fabric.id,
      label: isShared ? `${name} (${fabric.short_code})` : name,
      detail: fabric.short_code,
      names: [fabric.name, fabric.vendor_code ?? '', fabric.short_code],
      unit: fabric.unit,
      supplierId: fabric.supplier_id,
      colors: listColors(fabric),
    }
  })
  return {
    ...createDirectory(choices),
    shortCodes: fabrics.map(({ short_code }) => short_code),
  }
}

export type FabricDirectory = ReturnType<typeof buildFabricDirectory>
