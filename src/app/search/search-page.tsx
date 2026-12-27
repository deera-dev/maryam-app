import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useCallback, useEffect, useRef } from 'react'
import { useIsDeveloper } from '@/features/brand-settings/use-is-developer'
import { useClient } from '@/lib/supabase'
import { cn } from '@/shared/cn'
import { useCurrentStaff } from '@/shared/current-staff'
import { SearchField } from '@/shared/list/search-field'
import { readListSearch } from '@/shared/list/use-list-choices'
import { messages } from '@/shared/messages'
import { ScreenHeader } from '@/shared/screen-header'
import { useGuideBook } from '../guide/use-guide-book'
import { homeShortcuts } from '../navigation/shortcuts'
import { FeatureGroup } from './feature-group'
import { openFeatures } from './features'
import { findFeatures } from './find-features'
import { FoundRecords } from './found-records'
import { searchEverything } from './search-requests'
import {
  focusSearch,
  moveThroughResults,
  searchFieldId,
  useFirstResult,
} from './use-search-keys'
import { dropFillers } from './words'

const texts = messages.search

export function SearchPage() {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const isDeveloper = useIsDeveloper()
  const { q = '' }: { q?: string } = useSearch({ strict: false })
  const search = dropFillers(q)
  const startsEmpty = useRef(q === '')

  useEffect(() => {
    if (startsEmpty.current) focusSearch()
  }, [])

  const changeSearch = useCallback(
    (next: string) =>
      navigate({
        to: '/search',
        search: readListSearch({ q: next }),
        replace: true,
        resetScroll: false,
      }),
    [navigate],
  )
  const records = useQuery({
    queryKey: ['search', brand.id, search],
    enabled: search !== '',
    queryFn: () => searchEverything(client, brand.id, search),
    placeholderData: keepPreviousData,
  })
  const { area, wantFirst } = useFirstResult(q, !records.isFetching)
  const open = openFeatures(brand, isDeveloper)
  const features = findFeatures(open, q)
  const book = useGuideBook()
  const guides = book?.guidesAbout(brand, q) ?? []
  const shortcuts = homeShortcuts(brand).flatMap(
    (page) => open.find(({ id }) => id === page) ?? [],
  )

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: arrow keys only move the focus between real links
    <div ref={area} className="flex flex-col gap-5 pb-6" onKeyDown={moveThroughResults}>
      <ScreenHeader title={texts.title} holdsSearch />
      <div className="mb-3">
        <SearchField
          id={searchFieldId}
          label={texts.label}
          value={q}
          onChange={changeSearch}
          onEnter={wantFirst}
        />
      </div>
      {search === '' ? (
        <>
          <p className="px-3 text-muted-foreground">{texts.about}</p>
          <FeatureGroup title={texts.shortcuts} features={shortcuts} />
        </>
      ) : (
        <div
          aria-busy={records.isPlaceholderData}
          className={cn('flex flex-col gap-5', records.isPlaceholderData && 'opacity-60')}
        >
          <FeatureGroup key={q} title={texts.features} features={features} isShort />
          {book ? <book.GuideGroup title={messages.guide.title} guides={guides} /> : null}
          <FoundRecords
            records={records}
            search={search}
            isAlone={features.length + guides.length === 0}
          />
        </div>
      )}
    </div>
  )
}
