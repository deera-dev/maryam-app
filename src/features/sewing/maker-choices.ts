import type { AppClient } from '@/lib/supabase'

type Coded = { id: string; code: string; name: string }

const toOption = ({ id, code, name }: Coded) => ({
  value: id,
  label: `${code} · ${name}`,
})

export async function listMakerChoices(client: AppClient, brandId: string) {
  const [workers, workshops] = await Promise.all([
    client
      .from('workers')
      .select('id, code, name')
      .eq('brand_id', brandId)
      .eq('does_sewing', true)
      .is('archived_at', null)
      .order('name'),
    client
      .from('sewing_workshops')
      .select('id, code, name')
      .eq('brand_id', brandId)
      .is('archived_at', null)
      .order('name'),
  ])
  if (workers.error) throw workers.error
  if (workshops.error) throw workshops.error
  return {
    workers: workers.data.map(toOption),
    workshops: workshops.data.map(toOption),
  }
}
