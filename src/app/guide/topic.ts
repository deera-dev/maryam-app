import type { PageRoles } from '@/shared/current-staff'
import type { PageId } from '../navigation/app-pages'
import type { PlaceId } from '../search/features'

export type Topic = {
  title: string
  places: (PageId | PlaceId)[]
  roles?: PageRoles | 'everyone'
  steps: string[]
  questions: [ask: string, answer: string][]
}
