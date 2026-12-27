import { plainText } from '@/shared/entry-table/directory'
import type { EntryRow, ReportProblem } from '@/shared/entry-table/entry-rows'
import type { MissingItem } from '@/shared/entry-table/missing-panel'
import { messages } from '@/shared/messages'
import type { FabricDirectory } from './fabric-directory'

const texts = messages.receiveFabric

export type FoundColor = {
  colorway_id?: string
  color_code?: string
  color_name?: string
}

export function splitColor(text: string) {
  const [, code, name] = /^([^\s·]*\d[^\s·]*)(?:[\s·:.-]+(.+))?$/.exec(text.trim()) ?? []
  return code ? { code, name: name ?? '' } : { code: '', name: text.trim() }
}

export function createColorFinder(fabrics: FabricDirectory, newColors: string[]) {
  const missing = new Map<string, MissingItem>()
  const namesByCode = new Map<string, string>()

  function find(
    row: EntryRow,
    fabricId: string,
    report: ReportProblem,
  ): FoundColor | undefined {
    const typed = (row.color ?? '').trim()
    if (typed === '') {
      report('color', messages.check.choose, true)
      return undefined
    }
    const known = fabrics.choices.find(({ id }) => id === fabricId)?.colors
    const found = known?.find(typed)
    if (found) return { colorway_id: found.id }

    const { code, name } = splitColor(typed)
    if (!name) {
      report('color', texts.nameColor)
      return undefined
    }
    const place = `${fabricId}|${code}`
    const nameBefore = code ? namesByCode.get(place) : undefined
    if ((code && known?.find(code)) || (nameBefore && nameBefore !== plainText(name))) {
      report('color', messages.fabric.duplicateColor)
      return undefined
    }
    namesByCode.set(place, plainText(name))

    const key = `${fabricId}|${plainText(typed)}`
    if (known && !newColors.includes(key)) {
      const label = texts.unknownColor
        .replace('{color}', typed)
        .replace('{fabric}', (row.fabric ?? '').trim())
      missing.set(key, { key, label })
      report('color', messages.entryTable.unlisted)
      return undefined
    }
    return { color_code: code, color_name: name }
  }

  return { find, missing }
}
