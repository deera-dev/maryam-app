import { messages } from '@/shared/messages'
import type { Feature, PlaceId } from './features'

const texts = messages.search

type Place = Partial<Pick<Feature, 'to' | 'overlay'>> & { id: PlaceId; name: string }

const places: Place[] = [
  { id: 'profile', to: '/account/profile', name: messages.profile.title },
  { id: 'drafts', to: '/account/drafts', name: messages.drafts.title },
  { id: 'ownPassword', name: messages.ownPassword.title, overlay: 'own-password' },
  { id: 'theme', name: messages.display.theme, overlay: 'theme' },
  { id: 'largeText', name: messages.display.largeText },
  { id: 'install', name: messages.install.title },
  { id: 'reportProblem', name: messages.reportProblem.title, overlay: 'report-problem' },
  { id: 'signOut', name: messages.account.signOut },
]

export const accountPlaces: Feature[] = places.map((place) => ({
  to: '/account',
  ...place,
  about: texts.inside.replace('{place}', messages.account.title),
  words: texts.places[place.id],
  icon: 'account',
  roles: 'everyone',
}))
