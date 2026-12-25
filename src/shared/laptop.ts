export const isLaptop = () =>
  window.matchMedia('(hover: hover) and (pointer: fine)').matches

export function focusOnLaptop(field: HTMLElement | null) {
  if (field && isLaptop()) field.focus()
}
