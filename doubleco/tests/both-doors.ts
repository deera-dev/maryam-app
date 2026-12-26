import { addBrand } from '../../tests/sample-brand'
import * as cards from '../src/features/sewing-cards/api/schema'
import * as orders from '../src/features/work-orders/api/schema'
import { today } from '../src/server/days'
import { callAction } from '../src/shared/lib/bff-action'
import { done, order, payOn } from './actions'
import { addWorkshopFloor, given, type Maryam, openMaryam } from './maryam-side'
import { signInWith } from './sample-user'

export const reason = 'Salah input'
export const sew = (action: string, input: object) =>
  callAction('sewing-cards', action, done, input)
export const pay = (action: string, input: object) =>
  callAction('payroll', action, done, input)

const wolfis = {
  ...order,
  fabric: 'WOLFIS',
  fabricCode: 'WLF',
  cutter: 'WAWAN',
  combination: null,
  sizes: ['MIDI'],
}

export async function saveInDoubleco(changes: { id?: string; pattern?: string } = {}) {
  const saved = await callAction(
    'work-orders',
    changes.id ? 'update' : 'create',
    orders.savedIdSchema,
    { ...wolfis, ...changes },
  )
  return saved.id
}

export async function cutInDoubleco(workOrderId: string, ...quantities: number[]) {
  const issued = await callAction('sewing-cards', 'record_bundles', cards.issuedSchema, {
    workOrderId,
    takenOn: today(),
    bundles: quantities.map((quantity) => ({ size: 'MIDI', quantity })),
  })
  return issued.numbers
}

export async function openBothDoors() {
  const subdomain = addBrand()
  const ids = addWorkshopFloor(subdomain)
  await signInWith(subdomain, ['admin'])
  const maryam = await openMaryam(subdomain)
  return { ids, maryam, ...maryamSteps(maryam, ids) }
}

function maryamSteps(maryam: Maryam, ids: ReturnType<typeof addWorkshopFloor>) {
  const cutting = (work_order_id: string, quantity: number) => ({
    product_model_id: crypto.randomUUID(),
    brand_id: ids.brand,
    cutter_id: ids.cutter,
    cut_on: today(),
    main_fabric_id: ids.fabric,
    short_code: 'WLF',
    usages: [{ colorway_id: ids.black, quantity: 5 }],
    results: [{ colorway_id: ids.black, size_id: ids.midi, quantity }],
    work_order_id,
  })
  return {
    cutting,
    async orderInMaryam(pattern_code: string) {
      const work_order_id = crypto.randomUUID()
      await given(
        maryam.rpc('save_work_order', {
          work_order_id,
          brand_id: ids.brand,
          cutter_id: ids.cutter,
          ordered_on: today(),
          main_fabric_id: ids.fabric,
          combination_fabric_ids: [],
          size_ids: [ids.midi],
          pattern_code,
        }),
      )
      return work_order_id
    },
    async cutInMaryam(work_order_id: string, quantity: number) {
      const values = cutting(work_order_id, quantity)
      await given(maryam.rpc('record_cutting', values))
      return values.product_model_id
    },
    async modelOf(work_order_id: string) {
      const found = maryam
        .from('product_models')
        .select('id')
        .eq('work_order_id', work_order_id)
      return (await given(found.is('voided_at', null).single())).id
    },
    async cardId(number: string) {
      const found = maryam.from('sewing_cards').select('id').eq('number', number)
      return (await given(found.single())).id
    },
    payLines: () =>
      given(maryam.rpc('list_payroll', { brand_id: ids.brand, pays_on: payOn })),
    handInFromDoubleco: (number: string, tailorId = ids.sewer) =>
      sew('submit', { number, tailorId, submittedOn: today(), confirmed: true }),
    handInFromMaryam: (sewing_card_id: string) =>
      given(
        maryam.rpc('hand_in_sewing_card', {
          sewing_card_id,
          worker_id: ids.sewer,
          sewing_workshop_id: null as unknown as string,
          handed_in_on: today(),
        }),
      ),
  }
}
