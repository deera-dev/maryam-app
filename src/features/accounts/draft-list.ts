import type { AppClient } from '@/lib/supabase'
import type { FormName } from '@/shared/drafts/draft-server'
import type { ListPage } from '@/shared/list/use-listed-rows'
import { messages } from '@/shared/messages'
import { type DraftLink, draftLinks } from './draft-links'

export type DraftRow = {
  id: string
  title: string
  link: DraftLink
  lastEditedBy: string
  editingBy: string | null
  isOwn: boolean
  formName: string
  updatedAt: string
}
type DraftSort = keyof typeof messages.drafts.sorts

function isFormName(name: string): name is FormName {
  return name in draftLinks
}

async function loadDrafts(client: AppClient, brandId: string): Promise<DraftRow[]> {
  const { data, error } = await client.rpc('list_drafts', { brand_id: brandId })
  if (error) throw error
  return data.flatMap((draft) => {
    const { id, form_name, record_id } = draft
    if (!isFormName(form_name)) return []
    const form = messages.drafts.forms[form_name]
    return {
      id,
      title: record_id ? form : messages.drafts.newRecord.replace('{form}', form),
      link: draftLinks[form_name](id, record_id),
      lastEditedBy: draft.last_edited_by_name,
      editingBy: draft.editing_by_name,
      isOwn: draft.is_own,
      formName: form_name,
      updatedAt: draft.updated_at,
    }
  })
}

export async function listDrafts(
  client: AppClient,
  brandId: string,
  page: ListPage<DraftSort, 'forms' | 'owners'>,
) {
  const { search, sort, chosen, after_id, page_size } = page
  const words = search.toLowerCase()
  const found = (await loadDrafts(client, brandId)).filter(
    ({ title, lastEditedBy, isOwn, formName }) =>
      `${title} ${lastEditedBy}`.toLowerCase().includes(words) &&
      (chosen.forms.length === 0 || chosen.forms.includes(formName)) &&
      (chosen.owners.length === 0 || chosen.owners.includes(isOwn ? 'mine' : 'others')),
  )
  if (sort === 'oldest') found.reverse()
  const start = after_id ? found.findIndex(({ id }) => id === after_id) + 1 : 0
  return found.slice(start, start + page_size)
}
