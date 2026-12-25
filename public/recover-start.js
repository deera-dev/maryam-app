{
  const texts = document.currentScript.dataset
  const triesKey = 'maryam-start-tries'
  const pauses = [1000, 2000, 4000, 8000, 16_000]
  const tries = Number(sessionStorage.getItem(triesKey)) || 0

  const openAgain = (nextTries) => {
    sessionStorage.setItem(triesKey, String(nextTries))
    window.location.reload()
  }

  const showMessage = () => {
    const isWaiting = tries < pauses.length
    const box = document.createElement('div')
    box.setAttribute('role', isWaiting ? 'status' : 'alert')
    box.style.cssText = 'padding: 2rem 1.25rem; font: 600 1.125rem/1.5 sans-serif'
    box.textContent = isWaiting ? texts.starting : texts.notStarted
    if (!isWaiting) {
      const button = document.createElement('button')
      button.type = 'button'
      button.style.cssText =
        'display: block; margin-top: 1rem; padding: 0.75rem 1.5rem; border: 0; border-radius: 999px; background: #9b4069; color: #fff; font: inherit'
      button.textContent = texts.retry
      button.addEventListener('click', () => openAgain(0))
      box.append(button)
    }
    document.body.prepend(box)
  }

  const readAddress = (target) => {
    if (target instanceof HTMLScriptElement) return target.src
    if (target instanceof HTMLLinkElement && target.rel === 'stylesheet')
      return target.href
    return ''
  }

  const isAppFile = (target) =>
    readAddress(target).startsWith(`${window.location.origin}/assets/`)

  const onStarted = () => {
    window.removeEventListener('error', onMissingFile, true)
    sessionStorage.removeItem(triesKey)
  }

  const onMissingFile = ({ target }) => {
    if (!isAppFile(target)) return
    window.removeEventListener('error', onMissingFile, true)
    window.removeEventListener('load', onStarted)
    if (document.body) showMessage()
    else document.addEventListener('DOMContentLoaded', showMessage)
    if (tries < pauses.length) setTimeout(() => openAgain(tries + 1), pauses[tries])
  }

  window.addEventListener('error', onMissingFile, true)
  window.addEventListener('load', onStarted, { once: true })
}
