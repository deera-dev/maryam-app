export function fakePayItems(finishing: number) {
  return [
    {
      kind: 'card',
      id: 'first',
      day: '2026-12-24',
      title: 'KJ-2612-0001',
      detail: 'W-001-WLF Midi',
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
      quantity: 20,
      unit_wage: null,
      amount: 40_000,
      fits: false,
    },
  ]
}
