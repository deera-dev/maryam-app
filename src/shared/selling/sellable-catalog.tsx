import { Images, LayoutList } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListResults } from '@/shared/list/list-results'
import { ListToolbar } from '@/shared/list/list-toolbar'
import { SearchField } from '@/shared/list/search-field'
import { useListedRows } from '@/shared/list/use-listed-rows'
import { useRowChoices } from '@/shared/list/use-row-choices'
import { messages } from '@/shared/messages'
import { inUse, useChoices } from '@/shared/records/use-choices'
import { useSizes } from '@/shared/records/use-sizes'
import { Button } from '@/shared/ui/button'
import { addOneSet } from './pick-rules'
import { SellableRow, SellableTile } from './sellable-item'
import {
  listSellableModels,
  type SellableModel,
  type SellableSize,
  type SellableSort,
} from './sellable-queries'
import { lineId, putLine, type SoldLine, takeOneSet } from './sold-lines'

const texts = messages.selling
export const pickedToast = 'picked-goods'

function sayAdded(text: string, line: Pick<SoldLine, 'code' | 'size_name'>) {
  return text.replace('{code}', () => `${line.code} ${line.size_name}`)
}

const sorts = Object.keys(texts.sorts) as SellableSort[]

type SellableCatalogProps = {
  locationId: string
  lines: SoldLine[]
  onChange: (change: (lines: SoldLine[]) => SoldLine[]) => void
}

export function SellableCatalog({ locationId, lines, onChange }: SellableCatalogProps) {
  const client = useClient()
  const { brand, username } = useCurrentStaff()
  const viewKey = `maryam-selling-view:${username}`
  const [view, setView] = useState(() =>
    readFromDevice(viewKey) === 'photo' ? 'photo' : 'code',
  )
  const nextView = view === 'photo' ? 'code' : 'photo'
  const NextIcon = view === 'photo' ? LayoutList : Images
  const sizes = useSizes()
  const colors = useChoices('colors')
  const filters = [
    {
      id: 'sizes' as const,
      label: texts.size,
      options: (sizes.data ?? []).map(({ id, name }) => ({ value: id, label: name })),
    },
    { id: 'colors' as const, label: messages.color.title, options: inUse(colors.data) },
  ]
  const choices = useRowChoices({ sorts, filters })
  const list = useListedRows({
    choices,
    filters,
    queryKey: ['stock', 'sellable', brand.id, locationId],
    loadPage: (page) =>
      listSellableModels(client, { brandId: brand.id, locationId }, page),
  })

  function changeView() {
    keepOnDevice(viewKey, nextView)
    setView(nextView)
  }

  function pick(line: SoldLine) {
    onChange((current) => putLine(current, line))
    toast(sayAdded(texts.added, line), { id: pickedToast, duration: 2000, action: null })
  }

  function addSet(model: SellableModel, size: SellableSize) {
    onChange((current) => {
      const line = addOneSet(model, size, current)
      return line ? putLine(current, line) : current
    })
    const line = { code: model.code, size_name: size.name }
    toast(sayAdded(texts.addedSet, line), {
      id: pickedToast,
      duration: 5000,
      action: {
        label: texts.undo,
        onClick: () =>
          onChange((current) =>
            takeOneSet(current, lineId(model.id, size.id, 'color_set')),
          ),
      },
    })
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <search
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.preventDefault()
        }}
      >
        <SearchField
          label={texts.search}
          value={choices.search}
          onChange={choices.changeSearch}
          startsHere
        />
      </search>
      <ListToolbar
        name="selling"
        choices={choices}
        sorts={texts.sorts}
        filters={filters}
        view={null}
        tools={
          <Button variant="outline" size="sm" onClick={changeView}>
            <NextIcon aria-hidden className="size-5" />
            {texts.views[nextView]}
          </Button>
        }
      />
      <ListResults
        label={texts.catalog}
        icon="gown"
        list={list}
        choices={choices}
        empty={texts.empty}
        isGrid={view === 'photo'}
      >
        {(model) =>
          view === 'photo' ? (
            <SellableTile model={model} lines={lines} onPick={pick} onAddSet={addSet} />
          ) : (
            <SellableRow model={model} lines={lines} onPick={pick} onAddSet={addSet} />
          )
        }
      </ListResults>
    </div>
  )
}
