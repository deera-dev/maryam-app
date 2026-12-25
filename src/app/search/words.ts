import { messages } from '@/shared/messages'

export function splitWords(text: string) {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
}

const fillers = new Set(splitWords(messages.search.fillers))

export function dropFillers(text: string) {
  const typed = text.trim().split(/\s+/)
  const kept = typed.filter((word) => !fillers.has(word.toLowerCase()))
  return (kept.length > 0 ? kept : typed).join(' ')
}

function countMistakes(typed: string, meant: string) {
  let row = Array.from({ length: meant.length + 1 }, (_, place) => place)
  for (const [line, letter] of [...typed].entries()) {
    const next = [line + 1]
    for (const [place, wanted] of [...meant].entries()) {
      const changed = (row[place] ?? 0) + (letter === wanted ? 0 : 1)
      next.push(Math.min(changed, (row[place + 1] ?? 0) + 1, (next[place] ?? 0) + 1))
    }
    row = next
  }
  return row.at(-1) ?? 0
}

export function isTypoOf(typed: string, meant: string) {
  if (typed.length < 4 || /\d/.test(typed)) return false
  const allowed = typed.length >= 7 ? 2 : 1
  return [typed.length - 1, typed.length, typed.length + 1].some(
    (length) => countMistakes(typed, meant.slice(0, length)) <= allowed,
  )
}
