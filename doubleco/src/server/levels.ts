import type { WageLevel } from './database'

export type Category = 'S' | 'M' | 'L'

const levels = { S: 'easy', M: 'medium', L: 'hard' } as const
const categories = { easy: 'S', medium: 'M', hard: 'L' } as const

export const levelOf = (category: Category): WageLevel => levels[category]
export const categoryOf = (level: WageLevel): Category => categories[level]
