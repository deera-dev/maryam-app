import { dropFillers, isTypoOf, splitWords } from './words'

export type Findable = {
  name: string
  oldNames?: readonly string[] | undefined
  about: string
  words: string
}

type Fits = (typed: string, word: string) => boolean

const startsWord: Fits = (typed, word) => word.startsWith(typed)

function placeOf(fields: string[][], typed: string, fits: Fits) {
  for (const [field, words] of fields.entries()) {
    const place = words.findIndex((word) => fits(typed, word))
    if (place !== -1) return field + place / 100
  }
  return null
}

function measureFields(texts: string[], typed: string[], fits: Fits) {
  const fields = texts.map(splitWords)
  let distance = 0
  for (const word of typed) {
    const place = placeOf(fields, word, fits)
    if (place === null) return null
    distance += place
  }
  return distance
}

function measure(feature: Findable, typed: string[], fits: Fits) {
  const { name, oldNames = [], words, about } = feature
  const distances = [name, ...oldNames]
    .map((title) => measureFields([title, words, about], typed, fits))
    .filter((distance) => distance !== null)
  return distances.length > 0 ? Math.min(...distances) : null
}

function rank<Row extends Findable>(features: Row[], typed: string[], fits: Fits) {
  return features
    .flatMap((feature) => {
      const distance = measure(feature, typed, fits)
      return distance === null ? [] : [{ feature, distance }]
    })
    .sort((one, other) => one.distance - other.distance)
    .map(({ feature }) => feature)
}

export function findFeatures<Row extends Findable>(features: Row[], text: string) {
  const typed = splitWords(dropFillers(text))
  if (typed.length === 0) return []
  const found = rank(features, typed, startsWord)
  if (found.length > 0) return found
  return rank(
    features,
    typed,
    (word, candidate) => startsWord(word, candidate) || isTypoOf(word, candidate),
  )
}
