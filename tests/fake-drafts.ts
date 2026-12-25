type Body = {
  draft_id?: string
  editing_key: string
  form_name: string
  record_id?: string
  content?: Record<string, string>
  original?: Record<string, string>
  mode?: 'edit' | 'watch' | 'take_over'
}

type FakeDraft = {
  id: string
  form_name: string
  record_id: string | null
  content: Record<string, string>
  original: Record<string, string> | null
  updated_at: string
  last_edited_by_name: string
  editing_by_name: string | null
  editing_key: string | null
}

export function fakeDrafts(drafts: Partial<FakeDraft>[] = []) {
  const kept: FakeDraft[] = drafts.map((draft, index) => ({
    id: `draft-${index}`,
    form_name: 'brand_settings',
    record_id: null,
    content: {},
    original: null,
    updated_at: '2026-12-22T07:20:00Z',
    last_edited_by_name: 'Rina',
    editing_by_name: null,
    editing_key: null,
    ...draft,
  }))
  const mine = { last_edited_by_name: 'Rina', editing_by_name: 'Rina' }

  function change(
    { draft_id, editing_key, content }: Body,
    finish: (draft: FakeDraft) => string,
  ): [string] {
    const draft = kept.find(({ id }) => id === draft_id)
    if (!draft) return ['gone']
    if (draft.editing_key !== editing_key) return ['taken']
    if (content) Object.assign(draft, { content, ...mine })
    return [finish(draft)]
  }

  return {
    kept,
    answers: {
      'POST /rest/v1/rpc/open_draft': (body: Body): [unknown] => {
        const draft = kept.find(
          ({ id, form_name, record_id }) =>
            form_name === body.form_name &&
            record_id === (body.record_id ?? null) &&
            (!body.draft_id || id === body.draft_id),
        )
        if (!draft) return [[]]
        const free = !draft.editing_key && body.mode === 'edit'
        if (free || body.mode === 'take_over') {
          Object.assign(draft, { editing_key: body.editing_key, editing_by_name: 'Rina' })
        }
        const { editing_key, ...shown } = draft
        return [
          [
            {
              ...shown,
              started_by_name: shown.last_edited_by_name,
              is_own_session: shown.editing_by_name === 'Rina',
              can_edit: editing_key === body.editing_key,
            },
          ],
        ]
      },
      'POST /rest/v1/rpc/start_draft': (body: Body): [string] => {
        if (kept.some(({ record_id }) => record_id && record_id === body.record_id)) {
          return ['taken']
        }
        kept.push({
          id: body.draft_id ?? '',
          form_name: body.form_name,
          record_id: body.record_id ?? null,
          content: body.content ?? {},
          original: body.original ?? null,
          updated_at: '2026-12-25T07:20:00Z',
          editing_key: body.editing_key,
          ...mine,
        })
        return ['saved']
      },
      'POST /rest/v1/rpc/save_draft': (body: Body) => change(body, () => 'saved'),
      'POST /rest/v1/rpc/leave_draft': (body: Body) =>
        change(body, (draft) => {
          Object.assign(draft, { editing_key: null, editing_by_name: null })
          return 'saved'
        }),
      'POST /rest/v1/rpc/discard_draft': (body: Body) =>
        change(body, (draft) => {
          kept.splice(kept.indexOf(draft), 1)
          return 'discarded'
        }),
    },
  }
}
