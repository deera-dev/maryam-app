import type { AppClient } from '@/lib/supabase'
import type { StaffBrand } from '@/shared/current-staff'
import type { ReceiptBrand } from './receipt-parts'

export const receiptBrandQuery = (client: AppClient, brand: StaffBrand) => ({
  queryKey: ['brand_settings', 'receipt', brand.id],
  queryFn: async (): Promise<ReceiptBrand> => {
    const { data, error } = await client
      .from('brand_settings')
      .select('whatsapp_number, document_footer')
      .eq('brand_id', brand.id)
      .maybeSingle()
    if (error) throw error
    return {
      name: brand.name,
      whatsapp: data?.whatsapp_number ?? null,
      footer: data?.document_footer ?? null,
    }
  },
})
