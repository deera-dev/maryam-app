import { expect, it, vi } from 'vitest'
import { showProblem } from './use-shown-problem'

function openForm(problem: { top: number; bottom: number }) {
  document.body.innerHTML = `
    <form>
      <p role="alert" id="note"></p>
      <fieldset>
        <input aria-invalid="true" />
        <button type="submit"></button>
      </fieldset>
    </form>`
  const form = document.querySelector('form') as HTMLFormElement
  const field = form.querySelector('input') as HTMLInputElement
  const button = form.querySelector('button') as HTMLButtonElement
  field.getBoundingClientRect = () => problem as DOMRect
  button.getBoundingClientRect = () => ({ top: 700 }) as DOMRect
  field.scrollIntoView = vi.fn()
  return { form, field }
}

it('scrolls to a wrong field that the save button covers', () => {
  const { form, field } = openForm({ top: 900, bottom: 960 })
  showProblem(form)
  expect(field.scrollIntoView).toHaveBeenCalledOnce()
})

it('stays put when the wrong field is in sight', () => {
  const { form, field } = openForm({ top: 300, bottom: 360 })
  showProblem(form)
  expect(field.scrollIntoView).not.toHaveBeenCalled()
})
