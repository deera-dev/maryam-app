import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import type { IconName } from '@/shared/icons/shapes'
import { ResultGroup, ResultIcon, resultRowClasses } from '../search/result-group'
import type { GuideRole } from './daily-topics'
import type { Guide } from './guides'
import type { SectionId } from './sections'

export const sectionIcons: Record<SectionId, IconName> = {
  store: 'shop',
  deliveries: 'box',
  products: 'gown',
  materials: 'foldedFabric',
  cutting: 'scissors',
  sewing: 'sewingMachine',
  finishing: 'iron',
  pay: 'payslip',
  money: 'wallet',
  reports: 'clipboard',
  people: 'people',
  settings: 'label',
  general: 'home',
}

export function iconOfGuide({ features, section }: Guide) {
  return features[0]?.icon ?? sectionIcons[section]
}

type GuideGroupProps = { title: string; guides: Guide[]; role?: GuideRole | undefined }

export function GuideGroup({ title, guides, role }: GuideGroupProps) {
  if (guides.length === 0) return null
  return (
    <ResultGroup title={title}>
      {guides.map((guide) => (
        <li key={guide.id}>
          <Link
            to="/guide/$topicId"
            params={{ topicId: guide.id }}
            search={role ? { role } : {}}
            className={resultRowClasses}
          >
            <ResultIcon name={iconOfGuide(guide)} />
            <span className="min-w-0 flex-1 self-center break-words font-bold text-lg leading-tight tracking-tight">
              {guide.title}
            </span>
            <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
          </Link>
        </li>
      ))}
    </ResultGroup>
  )
}
