import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'

export function useSizes() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery({
    queryKey: ['sizes', 'choices', brand.id],
    queryFn: async () => {
      const { data, error } = await client
        .from('sizes')
        .select('id, name')
        .eq('brand_id', brand.id)
        .is('archived_at', null)
        .order('sort_order')
      if (error) throw error
      return data
    },
  })
}
