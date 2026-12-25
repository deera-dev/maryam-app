import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { brandTheme, contrast, defaultBrandColor } from './brand-color'

const styles = readFileSync('src/app/styles.css', 'utf8')
const starting = readFileSync('src/app/brand-colors.css', 'utf8')
const modes = ['light', 'dark'] as const
const colors = [
  defaultBrandColor,
  '#2f5d62',
  '#ffffff',
  '#000000',
  '#ffe600',
  '#00c2ff',
  '#808080',
]

function token(name: string) {
  const pair = new RegExp(
    `--${name}: light-dark\\((#[0-9a-f]{6}), (#[0-9a-f]{6})\\)`,
  ).exec(styles)
  if (!pair?.[1] || !pair[2]) throw new Error(`No color for ${name}`)
  return [pair[1], pair[2]] as const
}

const cases = colors.flatMap((color) =>
  modes.map((mode, place) => {
    const theme = Object.entries(brandTheme(color)).map(
      ([name, shades]) => [name, shades[place]] as const,
    )
    return [color, mode, Object.fromEntries(theme)] as const
  }),
)

it.each(cases)('text in brand color %s is readable in the %s mode', (_, mode, theme) => {
  const place = mode === 'light' ? 0 : 1
  for (const surface of ['background', 'card', 'wash'] as const) {
    const shade = theme[surface] ?? ''
    for (const text of ['foreground', 'muted-foreground', 'primary'] as const) {
      expect(contrast(theme[text] ?? '', shade)).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrast(token('destructive')[place], shade)).toBeGreaterThanOrEqual(4.5)
  }
})

function folds(cloth = '', lift = '') {
  return [0.36, 0.7, 1].map(
    (shine) =>
      `#${[1, 3, 5]
        .map((start) => {
          const [base = 0, raised = 0] = [cloth, lift].map(
            (hex) => Number.parseInt(hex.slice(start, start + 2), 16) / 255,
          )
          return Math.round((1 - (1 - base * shine) * (1 - raised)) * 255)
            .toString(16)
            .padStart(2, '0')
        })
        .join('')}`,
  )
}

it.each(cases)(
  'every fold of the cloth in %s is readable in the %s mode',
  (_, mode, theme) => {
    const isLight = mode === 'light'
    const text = isLight ? (theme.foreground ?? '') : '#ffffff'
    const icon = isLight ? (theme.primary ?? '') : '#ffffff'
    const cloths = [
      folds(theme.satin, theme['satin-lift']),
      folds(theme.tile, theme['tile-lift']),
      folds(theme['tile-deep'], theme['tile-lift']),
    ]
    for (const fold of cloths.flat()) {
      expect(contrast(text, fold)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(icon, fold)).toBeGreaterThanOrEqual(3)
    }
    for (const fold of [
      theme.accent ?? '',
      ...folds(theme.action, theme['action-lift']),
    ]) {
      expect(contrast('#ffffff', fold)).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrast(theme.foreground ?? '', theme.bar ?? '')).toBeGreaterThanOrEqual(4.5)
    expect(contrast('#ffffff', theme['satin-deep'] ?? '')).toBeGreaterThanOrEqual(7)
  },
)

it('keeps the cloth soft in the light mode', () => {
  const theme = brandTheme(defaultBrandColor)
  const [darkest = '', , brightest = ''] = folds(theme.satin[0], theme['satin-lift'][0])
  expect(contrast('#ffffff', darkest)).toBeLessThan(1.7)
  expect(contrast('#ffffff', brightest)).toBeLessThan(1.2)
})

it.each(cases)('the edge of a field in %s can be seen in the %s mode', (_, __, theme) => {
  const edge = theme['field-border'] ?? ''
  expect(contrast(edge, theme.background ?? '')).toBeGreaterThanOrEqual(3)
  expect(contrast(edge, theme.card ?? '')).toBeGreaterThanOrEqual(3)
})

it.each(['draft', 'pending', 'progress', 'done', 'voided'])(
  'the %s status is readable in both modes',
  (status) => {
    const [text, surface] = [token(`status-${status}-text`), token(`status-${status}`)]
    expect(contrast(text[0], surface[0])).toBeGreaterThanOrEqual(4.5)
    expect(contrast(text[1], surface[1])).toBeGreaterThanOrEqual(4.5)
  },
)

it.each([null, '', 'red', '#12'])('falls back when the brand color is %j', (color) => {
  expect(brandTheme(color)).toEqual(brandTheme(defaultBrandColor))
})

it.each(Object.entries(brandTheme(defaultBrandColor)))(
  'starts with the default brand color for %s',
  (name, [light, dark]) => {
    expect(starting).toContain(`--${name}-light: ${light};`)
    expect(starting).toContain(`--${name}-dark: ${dark};`)
  },
)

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
