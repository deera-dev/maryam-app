import { useEffect, useState } from 'react'

const pause = 350

export function useSettled<Value>(value: Value) {
  const [settled, setSettled] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), pause)
    return () => clearTimeout(timer)
  }, [value])

  return settled
}
