import { accountTopics } from './topics/account'
import { costTopics } from './topics/costs'
import { cuttingTopics } from './topics/cutting'
import { deliveryTopics } from './topics/deliveries'
import { finishingTopics } from './topics/finishing'
import { generalTopics } from './topics/general'
import { materialTopics } from './topics/materials'
import { moneyTopics } from './topics/money'
import { orderTopics } from './topics/orders'
import { payTopics } from './topics/pay'
import { peopleTopics } from './topics/people'
import { printingTopics } from './topics/printing'
import { productTopics } from './topics/products'
import { reportTopics } from './topics/reports'
import { settingsTopics } from './topics/settings'
import { sewingTopics } from './topics/sewing'
import { storeTopics } from './topics/store'
import { supplyTopics } from './topics/supplies'
import { yearlyTopics } from './topics/yearly'

export const guideSections = {
  store: storeTopics,
  deliveries: { ...deliveryTopics, ...orderTopics },
  products: { ...productTopics, ...costTopics },
  materials: { ...materialTopics, ...supplyTopics },
  cutting: cuttingTopics,
  sewing: sewingTopics,
  finishing: finishingTopics,
  pay: payTopics,
  money: moneyTopics,
  reports: reportTopics,
  people: peopleTopics,
  settings: { ...settingsTopics, ...yearlyTopics, ...printingTopics },
  general: { ...generalTopics, ...accountTopics },
}

export type SectionId = keyof typeof guideSections

type TopicIdsOf<Section> = Section extends unknown ? keyof Section : never

export type TopicId = TopicIdsOf<(typeof guideSections)[SectionId]>
