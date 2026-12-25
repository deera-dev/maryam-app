import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '@/shared/cn'
import { controlClasses } from '@/shared/ui/form-field'

const pauseMilliseconds = 300

type SearchFieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
}

export function SearchField({ label, value, onChange }: SearchFieldProps) {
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

  return (
    <div className="relative">
      <Search
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-4 my-auto size-5 text-primary"
      />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        className={cn(controlClasses, 'h-14 border-transparent pl-12 shadow-card')}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
      />
    </div>
  )
}
