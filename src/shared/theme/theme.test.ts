import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import {
  brandShades,
  contrast,
  defaultBrandColor,
  satinFold,
  softFold,
} from './brand-color'

const styles = readFileSync('src/app/styles.css', 'utf8')
const modes = ['light', 'dark'] as const

function token(name: string, mode: (typeof modes)[number]) {
  const pair = new RegExp(
    `--${name}: light-dark\\((#[0-9a-f]{6}), (#[0-9a-f]{6})\\)`,
  ).exec(styles)
  const plain = new RegExp(`--${name}: (#[0-9a-f]{6})`).exec(styles)
  const value = pair ? pair[mode === 'light' ? 1 : 2] : plain?.[1]
  if (!value) throw new Error(`No color for ${name}`)
  return value
}

const textOnSurface = [
  ['foreground', 'background'],
  ['foreground', 'field'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'field'],
  ['destructive', 'background'],
  ['foreground', 'card'],
  ['foreground', 'wash'],
  ['muted-foreground', 'card'],
  ['muted-foreground', 'wash'],
  ['status-draft-text', 'status-draft'],
  ['status-pending-text', 'status-pending'],
  ['status-progress-text', 'status-progress'],
  ['status-done-text', 'status-done'],
  ['status-voided-text', 'status-voided'],
]

it.each(modes.flatMap((mode) => textOnSurface.map((pair) => [mode, ...pair])))(
  '%s: %s is readable on %s',
  (mode, text = '', surface = '') => {
    const shown = mode as (typeof modes)[number]
    expect(contrast(token(text, shown), token(surface, shown))).toBeGreaterThanOrEqual(
      4.5,
    )
  },
)

it.each(
  modes.flatMap((mode) => [1, 2, 3, 4, 5, 6].map((cloth) => [mode, cloth] as const)),
)(
  '%s: the name and icon of a task are readable on the brightest fold of cloth %i',
  (mode, cloth) => {
    const fold = satinFold(token(`cloth-${cloth}`, mode))
    expect(contrast(token('on-satin', mode), fold)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('thread', mode), fold)).toBeGreaterThanOrEqual(3)
  },
)

it.each(modes)('%s: the edge of a field can be seen', (mode) => {
  expect(
    contrast(token('field-border', mode), token('background', mode)),
  ).toBeGreaterThanOrEqual(3)
})

it.each([
  defaultBrandColor,
  '#ffffff',
  '#000000',
  '#ffe600',
  '#00c2ff',
  '#2f5d62',
  '#808080',
])('brand color %s stays readable in both modes', (color) => {
  const shades = brandShades(color)
  for (const mode of modes) {
    const shade = shades[mode]
    expect(contrast(shade, token('background', mode))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(shade, token('field', mode))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(shade, token('wash', mode))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('primary-foreground', mode), shade)).toBeGreaterThanOrEqual(4.5)
  }
  const onSatin = token('on-satin', 'light')
  for (const satin of [shades.satinLight, shades.satinDark]) {
    expect(contrast(onSatin, satinFold(satin))).toBeGreaterThanOrEqual(4.5)
  }
  expect(contrast(shades.satinLight, softFold(shades.softLight))).toBeGreaterThanOrEqual(
    4.5,
  )
  expect(contrast(onSatin, shades.softDark)).toBeGreaterThanOrEqual(4.5)
})

it('keeps a brand color that is already readable', () => {
  expect(brandShades('#7a4b5d').light).toBe('#7a4b5d')
})

it.each([null, '', 'red', '#12'])('falls back when the brand color is %j', (color) => {
  expect(brandShades(color)).toEqual(brandShades(defaultBrandColor))
})

it('starts with the default brand color before the app knows the brand', () => {
  const shades = brandShades(defaultBrandColor)
  expect(token('brand-light', 'light')).toBe(shades.light)
  expect(token('brand-dark', 'dark')).toBe(shades.dark)
  expect(token('satin-light', 'light')).toBe(shades.satinLight)
  expect(token('satin-dark', 'dark')).toBe(shades.satinDark)
  expect(token('satin-soft-light', 'light')).toBe(shades.softLight)
  expect(token('satin-soft-dark', 'dark')).toBe(shades.softDark)
})

const sources = import.meta.glob('/src/**/*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

it.each(Object.keys(sources).filter((path) => !path.includes('.test.')))(
  '%s takes its colors from the theme',
  (path) => {
    expect(sources[path]).not.toMatch(/#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|oklch)\(/i)
    expect(sources[path]).not.toMatch(
      /\b(?:bg|text|border|ring|fill|stroke)-(?:white|black|[a-z]+-\d{2,3})\b/,
    )
  },
)
