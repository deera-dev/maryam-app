import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { cuttingRecorders } from '@/shared/product-models/model-roles'
import { Button } from '@/shared/ui/button'
import { countUnpricedCuts } from './report-requests'

const texts = messages.cuttingWage

export function UnpricedCuts({ payday }: { payday: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { data } = useQuery({
    queryKey: ['payroll', 'unpriced-cuts', brand.id, payday],
    queryFn: () => countUnpricedCuts(client, brand.id, payday),
  })
  if (!data || data.without_spreads + data.without_rate === 0) return null

  return (
    <div className="flex max-w-xl flex-col items-start gap-2 rounded-card bg-wash p-4">
      <p>
        {texts.waiting.replace(
          '{amount}',
          formatNumber(data.without_spreads + data.without_rate),
        )}
      </p>
      <span className="flex flex-wrap gap-x-4 gap-y-2">
        {data.without_spreads > 0 && holdsRole(brand, cuttingRecorders) ? (
          <Button asChild variant="link" size="inline">
            <Link to="/cutting/spreads">{texts.fill}</Link>
          </Button>
        ) : null}
        {data.without_rate > 0 && managesBrand(brand) ? (
          <Button asChild variant="link" size="inline">
            <Link to="/settings/cutting-rates">{messages.cuttingRate.title}</Link>
          </Button>
        ) : null}
      </span>
    </div>
  )
}
