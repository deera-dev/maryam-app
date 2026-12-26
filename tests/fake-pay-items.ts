const cuts = [
  { code: 'W-003-WLF', spreads: 2, rate: 4000 },
  { code: 'W-004-WLF', spreads: 3, rate: 5000 },
]

export const fakeCutItems = cuts.map(({ code, spreads, rate }) => ({
  kind: 'cutting',
  id: code,
  day: '2026-12-24',
  title: code,
  detail: String(spreads),
  quantity: 100,
  unit_wage: rate,
  amount: rate * 100,
  fits: true,
}))

export const fakeSlipCuts = cuts.map((cut) => ({
  ...cut,
  id: cut.code,
  wage_payment_id: 'slip',
  cut_on: '2026-12-24',
  pieces: 100,
  amount: cut.rate * 100,
  is_correction: false,
}))

export function fakePayItems(finishing: number) {
  return [
    {
      kind: 'card',
      id: 'first',
      day: '2026-12-24',
      title: 'KJ-2612-0001',
      detail: 'W-001-WLF Midi',
      model_code: 'W-001-WLF',
      size_name: 'Midi',
      quantity: 15,
      unit_wage: 2000,
      amount: 30_000,
      fits: true,
    },
    ...(finishing > 0
      ? [
          {
            kind: 'finishing',
            id: 'ironed',
            day: '2026-12-24',
            title: 'Setrika',
            detail: 'W-002-WLF',
            model_code: 'W-002-WLF',
            size_name: null,
            quantity: finishing,
            unit_wage: 500,
            amount: finishing * 500,
            fits: true,
          },
        ]
      : []),
    {
      kind: 'defect',
      id: 'fault',
      day: '2026-12-24',
      title: 'KJ-2612-0002',
      detail: 'W-001-WLF Midi',
      model_code: 'W-001-WLF',
      size_name: 'Midi',
      quantity: 20,
      unit_wage: null,
      amount: 40_000,
      fits: false,
    },
  ]
}
