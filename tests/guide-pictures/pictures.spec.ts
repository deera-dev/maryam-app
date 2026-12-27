import { mkdirSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { guideSections } from '@/app/guide/sections'
import type { Shot } from './shot'
import { cuttingShots, materialShots, productShots } from './shots/goods'
import { moneyShots, peopleShots, reportShots } from './shots/office'
import { generalShots, settingsShots } from './shots/settings'
import { deliveryShots, storeShots } from './shots/store'
import { finishingShots, payShots, sewingShots } from './shots/work'
import { takePicture } from './take-picture'

const shots: Record<string, Shot> = {
  ...storeShots,
  ...deliveryShots,
  ...productShots,
  ...materialShots,
  ...cuttingShots,
  ...sewingShots,
  ...finishingShots,
  ...payShots,
  ...moneyShots,
  ...reportShots,
  ...peopleShots,
  ...settingsShots,
  ...generalShots,
}

mkdirSync('src/app/guide/pictures', { recursive: true })

for (const [topic, shot] of Object.entries(shots)) {
  test(topic, async ({ page }) => {
    await takePicture(page, topic, shot)
  })
}

test('leaves no guide without a picture', () => {
  const topics = Object.values(guideSections).flatMap(Object.keys)
  expect(topics.filter((topic) => !shots[topic])).toEqual([])
})
