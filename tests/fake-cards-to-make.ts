const modelToCard = (id: string, code: string, midi: number) => ({
  id,
  code,
  cut_on: '2026-12-01',
  wage_level: null as string | null,
  is_waiting: true,
  sizes: [
    { id: 'midi', name: 'Midi', remaining: midi },
    { id: 'jumbo', name: 'Jumbo', remaining: 5 },
  ],
})
export const modelsToCard = () => [
  modelToCard('one', 'W-001-WLF', 19),
  { ...modelToCard('two', 'W-002-WLF', 12), wage_level: 'hard' },
  { ...modelToCard('old', 'W-003-WLF', 7), is_waiting: false },
  modelToCard('late', 'W-004-WLF', 30),
]
