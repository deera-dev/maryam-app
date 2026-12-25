import { screen, within } from '@testing-library/react'

export async function tableShown(name: string) {
  const table = within(await screen.findByRole('table', { name }))
  const [heading, ...rows] = table.getAllByRole('row')
  if (!heading) throw new Error(`The table ${name} has no heading`)
  return {
    headings: within(heading)
      .getAllByRole('columnheader')
      .map(({ textContent }) => textContent),
    rows: rows.map((row) => ({
      name: within(row).getByRole('rowheader').textContent,
      cells: within(row)
        .getAllByRole('cell')
        .map(({ textContent }) => textContent),
    })),
  }
}
