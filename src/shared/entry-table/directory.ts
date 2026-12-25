export type Choice = { id: string; label: string; detail?: string; names?: string[] }

const mostShown = 30

export function plainText(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

export function createDirectory<Found extends Choice>(choices: Found[]) {
  const labels = new Map(choices.map((choice) => [plainText(choice.label), choice]))
  const names = new Map<string, Found | null>()
  for (const choice of choices) {
    for (const name of new Set((choice.names ?? []).map(plainText))) {
      if (name) names.set(name, names.has(name) ? null : choice)
    }
  }

  return {
    choices,
    find(text: string): Found | undefined {
      const wanted = plainText(text)
      return labels.get(wanted) ?? names.get(wanted) ?? undefined
    },
    search(text: string): Found[] {
      const words = plainText(text).split(' ')
      return choices
        .filter(({ label, names = [] }) => {
          const all = plainText([label, ...names].join(' '))
          return words.every((word) => all.includes(word))
        })
        .slice(0, mostShown)
    },
  }
}

export type Directory<Found extends Choice = Choice> = ReturnType<
  typeof createDirectory<Found>
>
