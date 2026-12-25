export function readFromDevice(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function keepOnDevice(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    return
  }
}
