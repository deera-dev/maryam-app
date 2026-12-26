import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { focusOnLaptop } from '@/shared/laptop'

const pauseMilliseconds = 300

type SearchFieldProps = {
  id?: string
  label: string
  value: string
  onChange: (value: string) => void
  startsHere?: boolean
  onEnter?: () => void
}

export function SearchField(props: SearchFieldProps) {
  const { id, label, value, onChange, startsHere = false, onEnter } = props
  const [typed, setTyped] = useState(value)
  const [applied, setApplied] = useState(value)

  if (value !== applied) {
    setApplied(value)
    if (value !== typed.trim()) setTyped(value)
  }

  useEffect(() => {
    const next = typed.trim()
    if (next === value) return
    const timer = setTimeout(() => onChange(next), pauseMilliseconds)
    return () => clearTimeout(timer)
  }, [typed, value, onChange])

  function applyNow() {
    if (typed.trim() !== value) onChange(typed.trim())
  }

  return (
    <div className="relative">
      <Search
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-5 my-auto size-6 text-primary"
      />
      <input
        id={id}
        ref={startsHere ? focusOnLaptop : undefined}
        type="search"
        aria-label={label}
        placeholder={label}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        className="h-15 w-full min-w-0 rounded-full bg-card pr-5 pl-14 font-semibold text-lg shadow-card outline-none focus-visible:ring-[3px] focus-visible:ring-primary"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        onBlur={applyNow}
        onKeyDown={({ key, nativeEvent }) => {
          if (key !== 'Enter' || nativeEvent.isComposing) return
          applyNow()
          onEnter?.()
        }}
      />
    </div>
  )
}
