const openedWith = window.location.hash

export function hasBrokenLink(hash = openedWith) {
  return new URLSearchParams(hash.slice(1)).has('error_code')
}
