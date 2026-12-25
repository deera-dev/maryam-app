import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useClient } from '@/lib/supabase'
import { formatMoment } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { FormName } from './draft-server'

type OtherDraftsProps = {
  brandId: string
  formName: FormName
  children: (draftId: string, text: string) => ReactNode
}

export function OtherDrafts({ brandId, formName, children }: OtherDraftsProps) {
  const client = useClient()
  const drafts = useQuery({
    queryKey: ['other-drafts', brandId, formName],
    queryFn: async () => {
      const { data, error } = await client.rpc('list_drafts', {
        brand_id: brandId,
        only_form: formName,
      })
      if (error) throw error
      return data.filter(({ is_own, record_id }) => !is_own && record_id === null)
    },
  })

  if (!drafts.data?.length) return null
  return (
    <section className="w-full max-w-md">
      <h2 className="font-semibold text-muted-foreground">{messages.draft.others}</h2>
      <ul className="panel mt-2 overflow-hidden px-4">
        {drafts.data.map(({ id, last_edited_by_name, updated_at }) => (
          <li key={id} className="border-b last:border-b-0">
            {children(id, `${last_edited_by_name}, ${formatMoment(updated_at)}`)}
          </li>
        ))}
      </ul>
    </section>
  )
}
