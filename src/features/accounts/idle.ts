import { useEffect, useState } from 'react'

const lastActiveKey = 'maryam-last-active'
const checkEvery = 30_000

export function markActive(now = Date.now()) {
  localStorage.setItem(lastActiveKey, String(now))
}

export function forgetActivity() {
  localStorage.removeItem(lastActiveKey)
}

export function isIdle(minutes: number, now = Date.now()) {
  const lastActive = Number(localStorage.getItem(lastActiveKey))
  return lastActive > 0 && now - lastActive > minutes * 60_000
}

export function useIdle(minutes: number) {
  const [idle, setIdle] = useState(() => isIdle(minutes))

  useEffect(() => {
    if (idle) return
    let marked = Date.now()
    markActive(marked)

    const check = () => {
      const expired = isIdle(minutes)
      if (expired) setIdle(true)
      return expired
    }
    const onActivity = () => {
      if (Date.now() - marked < checkEvery || check()) return
      marked = Date.now()
      markActive(marked)
    }
    const timer = setInterval(check, checkEvery)
    window.addEventListener('pointerdown', onActivity)
    window.addEventListener('keydown', onActivity)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      window.removeEventListener('pointerdown', onActivity)
      window.removeEventListener('keydown', onActivity)
      document.removeEventListener('visibilitychange', check)
    }
  }, [idle, minutes])

  return idle
}
