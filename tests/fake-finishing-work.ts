const cards = [
  ['card', 'black-midi', 12],
  ['card', 'white-midi', 4],
  ['other', 'white-midi', 4],
] as const

export function fakeFinishingWork() {
  const state = { work: 'unpaid', defect: 'in_repair' }
  const work = () => ({
    id: 'work',
    product_model_id: 'first',
    model_code: 'W-002-WLF',
    task_name: 'Setrika',
    worker_id: 'ani',
    worker_code: 'F1',
    worker_name: 'Ani',
    quantity: 5,
    rate: 500,
    amount: 2500,
    worked_on: '2026-12-24',
    status: state.work,
    slip_number: null,
    note: null,
    recorded_by_name: 'Rina',
    void_reason: state.work === 'voided' ? 'Salah orang' : null,
  })
  const defect = () => ({
    id: 'defect',
    product_model_id: 'first',
    model_code: 'W-002-WLF',
    color_name: '1 · Hitam',
    size_name: 'Midi',
    reason_name: 'Jahitan lepas',
    is_sewing_fault: true,
    quantity: 2,
    found_on: '2026-12-24',
    returned_on: state.defect === 'returned' ? '2026-12-25' : null,
    status: state.defect,
    card_number: 'KJ-2612-0001',
    maker_name: 'Budi',
    note: null,
    recorded_by_name: 'Rina',
    void_reason: state.defect === 'voided' ? 'Salah catat' : null,
  })
  const change = (changes: Partial<typeof state>) => () => {
    Object.assign(state, changes)
    return [null, 204]
  }

  return {
    'POST /rest/v1/rpc/list_finishing_workers': () => [
      ['Ani', 'Sari'].map((name, index) => ({
        id: name.toLowerCase(),
        code: `F${index + 1}`,
        name,
        can_work: true,
        unpaid_pieces: index ? 0 : 5,
        unpaid_wage: index ? 0 : 2500,
        last_worked_on: index ? null : '2026-12-24',
      })),
    ],
    'POST /rest/v1/rpc/list_finishing_work': () => [[work()]],
    'POST /rest/v1/rpc/record_finishing_work': () => [null, 204],
    'POST /rest/v1/rpc/void_finishing_work': change({ work: 'voided' }),
    'GET /rest/v1/reject_reasons': () => [
      [{ id: 'loose', name: 'Jahitan lepas', is_sewing_fault: true }],
    ],
    'POST /rest/v1/rpc/list_finishing_cards': () => [
      cards.map(([sewing_card_id, product_item_id, quantity]) => ({
        sewing_card_id,
        product_item_id,
        quantity,
        number: sewing_card_id === 'card' ? 'KJ-2612-0001' : 'KJ-2612-0002',
        maker_code: '29',
        maker_name: 'Budi',
      })),
    ],
    'POST /rest/v1/rpc/list_finishing_defects': () => [[defect()]],
    'POST /rest/v1/rpc/record_finishing_defects': () => [null, 204],
    'POST /rest/v1/rpc/return_finishing_repair': change({ defect: 'returned' }),
    'POST /rest/v1/rpc/void_finishing_defect': change({ defect: 'voided' }),
  }
}
