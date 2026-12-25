import type { EntryColumn } from '@/shared/entry-table/entry-column'
import type { EntryRow } from '@/shared/entry-table/entry-rows'
import { messages } from '@/shared/messages'
import { findCode } from './old-codes'
import type { OpeningDirectory } from './opening-sheet'

export function openingColumns(directory: OpeningDirectory): EntryColumn[] {
  const findModel = ({ model = '' }: EntryRow) => findCode(model, directory).model
  return [
    {
      id: 'model',
      label: messages.cutting.code,
      headings: ['Kode', 'Model', 'Artikel'],
      kind: 'choice',
      directory: () => directory.models,
      carriesDown: true,
    },
    {
      id: 'color',
      label: messages.color.title,
      headings: ['Nama warna', 'Motif'],
      kind: 'choice',
      directory(row) {
        const model = findModel(row)
        return model?.isCut ? model.colorways : directory.colors
      },
    },
    ...directory.sizes.map(
      ({ id, name }): EntryColumn => ({
        id,
        label: name,
        headings: [name],
        kind: 'pieces',
        isClosed(row) {
          const model = findModel(row)
          if (!model?.isCut) return false
          const color = model.colorways.find(row.color ?? '')
          return color
            ? !color.sizeIds.includes(id)
            : !model.colorways.choices.some(({ sizeIds }) => sizeIds.includes(id))
        },
      }),
    ),
  ]
}
