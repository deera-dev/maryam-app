import type { KeyboardEvent } from 'react'

const fields =
  'input:enabled:not([type=radio], [type=checkbox]), select:enabled, textarea:enabled, button[aria-haspopup=dialog]:enabled'

export function moveToNextField(event: KeyboardEvent<HTMLFormElement>) {
  const { currentTarget: form, target, nativeEvent } = event
  if (event.defaultPrevented || event.key !== 'Enter' || nativeEvent.isComposing) return
  if (!(target instanceof HTMLElement) || !form.contains(target)) return
  if (event.ctrlKey || event.metaKey) {
    event.preventDefault()
    form.requestSubmit()
    return
  }
  if (!target.matches('input:not([type=radio], [type=checkbox])')) return
  const inOrder = [...form.querySelectorAll<HTMLElement>(fields)]
  const next = inOrder[inOrder.indexOf(target) + 1]
  if (!next) return
  event.preventDefault()
  next.focus()
  if (next instanceof HTMLInputElement) next.select()
}
