import { useMatches } from '@tanstack/react-router'

export function useShownPath() {
  return useMatches({ select: (matches) => matches.at(-1)?.pathname ?? '' })
}
