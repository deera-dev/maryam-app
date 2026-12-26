import { useEffect, useRef } from 'react'

function findProblem(form: HTMLFormElement) {
  return (
    form.querySelector('fieldset [aria-invalid=true], fieldset [role=alert]') ??
    form.querySelector('[role=alert]')
  )
}

export function showProblem(form: HTMLFormElement) {
  const problem = findProblem(form)
  if (!problem) return
  const { top, bottom } = problem.getBoundingClientRect()
  const saveButton = form.querySelector('[type=submit]')
  const end = saveButton?.getBoundingClientRect().top ?? window.innerHeight
  if (top >= 0 && bottom <= end) return
  problem.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
}

export function useShownProblem(submitCount: number, error: unknown) {
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (form.current && (submitCount > 0 || error)) showProblem(form.current)
  }, [submitCount, error])
  return form
}
