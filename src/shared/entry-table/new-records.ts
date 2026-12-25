export type NewRecords<Fields> = Record<string, Fields>

export function keepRecords<Fields extends object>(
  known: NewRecords<Fields>,
  names: { key: string; label: string }[],
  create: (label: string, latest: Fields | undefined) => Fields,
): NewRecords<Fields> {
  const latest = Object.values(known).at(-1)
  return {
    ...known,
    ...Object.fromEntries(names.map(({ key, label }) => [key, create(label, latest)])),
  }
}

export function changeRecord<Fields extends object>(
  known: NewRecords<Fields>,
  key: string,
  changes: Partial<NoInfer<Fields>>,
  shared: (keyof NoInfer<Fields>)[] = [],
): NewRecords<Fields> {
  const spread = shared.filter((field) => changes[field])
  return Object.fromEntries(
    Object.entries(known).map(([name, record]) => {
      if (name === key) return [name, { ...record, ...changes }]
      const filled = spread.filter((field) => !record[field])
      return [
        name,
        {
          ...record,
          ...Object.fromEntries(filled.map((field) => [field, changes[field]])),
        },
      ]
    }),
  )
}

export function removeRecord<Fields>(known: NewRecords<Fields>, key: string) {
  const { [key]: _removed, ...rest } = known
  return rest
}
