import { createMemoryHistory } from '@tanstack/react-router'
import { expect, it } from 'vitest'
import { messages } from '@/shared/messages'
import { createAppRouter } from '../router'
import { recordPlaces } from './record-places'

const router = createAppRouter(createMemoryHistory())

it.each(Object.entries(recordPlaces))('opens the page of a %s', (kind, { link }) => {
  const page = link('sample')
  expect(Object.keys(router.routesByPath)).toContain(page.to)
  expect(router.buildLocation(page as never).pathname).toMatch(/\/sample$/)
  expect(messages.search.kinds).toHaveProperty(kind)
})
