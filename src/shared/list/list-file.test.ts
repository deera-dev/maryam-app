import { expect, it, vi } from 'vitest'
import { loadEveryRow } from './list-file'

const rows = Array.from({ length: 230 }, (_, place) => ({ id: `row-${place}` }))

it('reads every page with the same choices, 100 rows at a time', async () => {
  const loadPage = vi.fn(
    async ({
      after_id,
      page_size,
    }: {
      after_id: string | undefined
      page_size: number
    }) => {
      const start = after_id ? rows.findIndex(({ id }) => id === after_id) + 1 : 0
      return rows.slice(start, start + page_size)
    },
  )
  const choices = { search: 'a', sort: 'name', chosen: { statuses: ['in_use'] } }
  expect(await loadEveryRow(loadPage, choices)).toEqual(rows)
  expect(loadPage).toHaveBeenCalledTimes(3)
  expect(loadPage).toHaveBeenLastCalledWith({
    ...choices,
    after_id: 'row-199',
    page_size: 100,
  })
})
